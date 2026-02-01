/**
 * CoinMarketCap News API Service
 *
 * Fetches news from CoinMarketCap's official news API.
 * Requires API key for authentication.
 *
 * Features:
 * - Automatic retry with exponential backoff for transient failures
 * - Rate limiting handling with configurable backoff
 * - Circuit breaker pattern for repeated failures
 * - Graceful degradation when API key is not provided
 */

import { createLogger } from '../../lib/logger.js';
import type { RawNews } from '../../types/news.js';

const logger = createLogger('CoinMarketCapNews');

/**
 * Raw news item from CoinMarketCap API
 */
interface CMCNewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  createdAt: string;
  subTitle?: string;
  meta?: {
    sourceDomain: string;
  };
  symbols?: string[];
}

/**
 * API Response structure
 */
interface CMCNewsResponse {
  status: {
    timestamp: string;
    error_code: number;
    error_message: string;
    elapsed: number;
    credit_count: number;
  };
  data: CMCNewsItem[];
}

/**
 * Error types for categorization
 */
export enum CoinMarketCapErrorType {
  AUTHENTICATION = 'AUTHENTICATION',
  RATE_LIMIT = 'RATE_LIMIT',
  NETWORK = 'NETWORK',
  TIMEOUT = 'TIMEOUT',
  SERVER = 'SERVER',
  UNKNOWN = 'UNKNOWN',
}

/**
 * Custom error class for CoinMarketCap API errors
 */
export class CoinMarketCapError extends Error {
  constructor(
    message: string,
    public readonly type: CoinMarketCapErrorType,
    public readonly statusCode?: number,
    public readonly retryable: boolean = false
  ) {
    super(message);
    this.name = 'CoinMarketCapError';
  }
}

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  retryableStatuses: Set<number>;
  retryableErrorTypes: Set<CoinMarketCapErrorType>;
}

/**
 * Circuit breaker state
 */
enum CircuitState {
  CLOSED = 'CLOSED',     // Normal operation
  OPEN = 'OPEN',         // Failing, reject requests
  HALF_OPEN = 'HALF_OPEN', // Testing if service recovered
}

/**
 * Circuit breaker configuration
 */
interface CircuitBreakerConfig {
  failureThreshold: number;
  recoveryTimeoutMs: number;
  halfOpenMaxCalls: number;
}

/**
 * CoinMarketCap News API Configuration
 */
export interface CoinMarketCapNewsConfig {
  apiKey: string;
  baseURL?: string;
  timeout?: number;
  retry?: Partial<RetryConfig>;
  circuitBreaker?: Partial<CircuitBreakerConfig>;
}

/**
 * Default retry configuration
 */
const DEFAULT_RETRY: RetryConfig = {
  maxAttempts: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  retryableStatuses: new Set([408, 429, 500, 502, 503, 504]),
  retryableErrorTypes: new Set([
    CoinMarketCapErrorType.RATE_LIMIT,
    CoinMarketCapErrorType.NETWORK,
    CoinMarketCapErrorType.TIMEOUT,
    CoinMarketCapErrorType.SERVER,
  ]),
};

/**
 * Default circuit breaker configuration
 */
const DEFAULT_CIRCUIT_BREAKER: CircuitBreakerConfig = {
  failureThreshold: 5,
  recoveryTimeoutMs: 60000, // 1 minute
  halfOpenMaxCalls: 3,
};

/**
 * CoinMarketCap News API Service
 *
 * Fetches cryptocurrency news from CoinMarketCap's official news API.
 * Requires a valid API key from https://coinmarketcap.com/api/
 *
 * Features:
 * - Retry with exponential backoff for transient failures
 * - Rate limiting handling
 * - Circuit breaker pattern
 * - Comprehensive error categorization
 */
export class CoinMarketCapNews {
  private readonly apiKey: string;
  private baseURL: string;
  private timeout: number;
  private retry: RetryConfig;
  private circuitBreaker: CircuitBreakerConfig;

  // Circuit breaker state
  private circuitState: CircuitState = CircuitState.CLOSED;
  private failureCount: number = 0;
  private lastFailureTime: number = 0;
  private halfOpenCallCount: number = 0;

  // Cryptocurrency symbols for filtering
  private readonly CRYPTO_KEYWORDS = new Set([
    'bitcoin', 'btc', 'ethereum', 'eth', 'crypto', 'cryptocurrency',
    'blockchain', 'defi', 'nft', 'altcoin', 'token', 'coin',
    'trading', 'exchange', 'wallet', 'mining', 'hash', 'satoshi',
    'binance', 'coinbase', 'solana', 'sol', 'ripple', 'xrp',
    'cardano', 'ada', 'dogecoin', 'doge', 'polygon', 'matic',
  ]);

  constructor(config: CoinMarketCapNewsConfig) {
    if (!config.apiKey) {
      throw new CoinMarketCapError(
        'CoinMarketCap API key is required',
        CoinMarketCapErrorType.AUTHENTICATION
      );
    }

    this.apiKey = config.apiKey;
    this.baseURL = config.baseURL || 'https://pro-api.coinmarketcap.com/v1';
    this.timeout = config.timeout || 10000;
    this.retry = { ...DEFAULT_RETRY, ...config.retry };
    this.circuitBreaker = { ...DEFAULT_CIRCUIT_BREAKER, ...config.circuitBreaker };

    logger.info('CoinMarketCap news service initialized', {
      baseURL: this.baseURL,
      timeout: this.timeout,
      maxRetries: this.retry.maxAttempts,
    });
  }

  /**
   * Fetch latest news from CoinMarketCap with retry logic
   *
   * @param limit - Number of news items to fetch (max: 100)
   * @returns Array of raw news items
   */
  async fetch(limit: number = 20): Promise<RawNews[]> {
    // Check circuit breaker
    if (this.circuitState === CircuitState.OPEN) {
      if (Date.now() - this.lastFailureTime > this.circuitBreaker.recoveryTimeoutMs) {
        this.circuitState = CircuitState.HALF_OPEN;
        this.halfOpenCallCount = 0;
        logger.info('Circuit breaker entering HALF_OPEN state');
      } else {
        throw new CoinMarketCapError(
          'Circuit breaker is OPEN - service temporarily unavailable',
          CoinMarketCapErrorType.SERVER,
          undefined,
          false
        );
      }
    }

    let lastError: CoinMarketCapError | null = null;
    let attempt = 0;

    while (attempt < this.retry.maxAttempts) {
      attempt++;
      const delayMs = this.calculateDelay(attempt);

      try {
        if (attempt > 1) {
          logger.info(`Retry attempt ${attempt - 1}/${this.retry.maxAttempts - 1}`, {
            delayMs,
            error: lastError?.message,
          });
          await this.sleep(delayMs);
        }

        const result = await this.fetchInternal(limit);
        this.onSuccess();
        return result;
      } catch (error) {
        const cmcError = this.classifyError(error);
        lastError = cmcError;

        logger.warn(`Fetch attempt ${attempt} failed`, {
          errorType: cmcError.type,
          retryable: cmcError.retryable,
          statusCode: cmcError.statusCode,
        });

        // Don't retry if error is not retryable
        if (!cmcError.retryable || attempt >= this.retry.maxAttempts) {
          this.onFailure();
          throw cmcError;
        }
      }
    }

    // Should never reach here, but TypeScript needs it
    this.onFailure();
    throw lastError || new CoinMarketCapError('Unknown error', CoinMarketCapErrorType.UNKNOWN);
  }

  /**
   * Internal fetch method without retry logic
   */
  private async fetchInternal(limit: number = 20): Promise<RawNews[]> {
    const startTime = Date.now();

    try {
      logger.info('Fetching news from CoinMarketCap', { limit });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const params = new URLSearchParams({
        start: '1',
        limit: Math.min(limit, 100).toString(),
      });

      const response = await fetch(`${this.baseURL}/content/v3/news?${params}`, {
        headers: {
          'X-CMC_PRO_API_KEY': this.apiKey,
          'Accept': 'application/json',
          'User-Agent': 'Bitcoin-News-Aggregator/1.0',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw this.createHttpError(response.status, response.statusText);
      }

      const data = await response.json() as CMCNewsResponse;

      if (data.status.error_code !== 0) {
        throw new CoinMarketCapError(
          `CoinMarketCap API error: ${data.status.error_message} (${data.status.error_code})`,
          this.mapApiErrorCode(data.status.error_code),
          undefined,
          this.isApiErrorCodeRetryable(data.status.error_code)
        );
      }

      const newsItems = this.transformToRawNews(data.data);

      logger.info('Successfully fetched news from CoinMarketCap', {
        count: newsItems.length,
        duration: Date.now() - startTime,
        creditCount: data.status.credit_count,
      });

      return newsItems;
    } catch (error) {
      if (error instanceof CoinMarketCapError) {
        throw error;
      }

      // Handle AbortError (timeout)
      if (error instanceof Error && error.name === 'AbortError') {
        throw new CoinMarketCapError(
          'Request timeout - API took too long to respond',
          CoinMarketCapErrorType.TIMEOUT,
          undefined,
          true
        );
      }

      // Handle network errors
      if (error instanceof TypeError) {
        throw new CoinMarketCapError(
          `Network error: ${error.message}`,
          CoinMarketCapErrorType.NETWORK,
          undefined,
          true
        );
      }

      // Unknown error
      throw new CoinMarketCapError(
        error instanceof Error ? error.message : 'Unknown error',
        CoinMarketCapErrorType.UNKNOWN
      );
    }
  }

  /**
   * Transform API response to RawNews format
   */
  private transformToRawNews(items: CMCNewsItem[]): RawNews[] {
    return items
      .filter((item) => this.isValidNewsItem(item))
      .filter((item) => this.isCryptoRelated(item))
      .map((item) => ({
        title: this.cleanTitle(item.title),
        content: item.subTitle || null,
        source: item.meta?.sourceDomain || item.source || 'CoinMarketCap',
        originalUrl: item.url,
        publishedAt: this.parseDate(item.createdAt),
      }));
  }

  /**
   * Validate news item has required fields
   */
  private isValidNewsItem(item: CMCNewsItem): boolean {
    return !!(
      item.title &&
      item.title.trim().length > 0 &&
      item.url &&
      item.url.trim().length > 0
    );
  }

  /**
   * Check if news is cryptocurrency-related
   */
  private isCryptoRelated(item: CMCNewsItem): boolean {
    const text = `${item.title} ${item.subTitle || ''}`.toLowerCase();
    return Array.from(this.CRYPTO_KEYWORDS).some((keyword) =>
      text.includes(keyword)
    );
  }

  /**
   * Clean and normalize title
   */
  private cleanTitle(title: string): string {
    return title
      .trim()
      .replace(/\s+/g, ' ')
      .substring(0, 500);
  }

  /**
   * Parse ISO date string to Date object
   */
  private parseDate(dateString: string): Date | null {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return null;
      }
      return date;
    } catch {
      return null;
    }
  }

  /**
   * Classify error into CoinMarketCapError
   */
  private classifyError(error: unknown): CoinMarketCapError {
    if (error instanceof CoinMarketCapError) {
      return error;
    }

    if (error instanceof Error) {
      return new CoinMarketCapError(
        error.message,
        CoinMarketCapErrorType.UNKNOWN,
        undefined,
        false
      );
    }

    return new CoinMarketCapError(
      'Unknown error occurred',
      CoinMarketCapErrorType.UNKNOWN
    );
  }

  /**
   * Create HTTP error from status code
   */
  private createHttpError(status: number, statusText: string): CoinMarketCapError {
    if (status === 401 || status === 403) {
      return new CoinMarketCapError(
        status === 401 ? 'Invalid CoinMarketCap API key' : 'Access forbidden - check API permissions',
        CoinMarketCapErrorType.AUTHENTICATION,
        status,
        false
      );
    }

    if (status === 429) {
      return new CoinMarketCapError(
        'CoinMarketCap API rate limit exceeded',
        CoinMarketCapErrorType.RATE_LIMIT,
        status,
        true
      );
    }

    if (status >= 500) {
      return new CoinMarketCapError(
        `CoinMarketCap API server error: ${statusText}`,
        CoinMarketCapErrorType.SERVER,
        status,
        true
      );
    }

    return new CoinMarketCapError(
      `API returned ${status}: ${statusText}`,
      CoinMarketCapErrorType.UNKNOWN,
      status,
      this.retry.retryableStatuses.has(status)
    );
  }

  /**
   * Map CoinMarketCap API error code to error type
   */
  private mapApiErrorCode(errorCode: number): CoinMarketCapErrorType {
    // CoinMarketCap specific error codes
    const authErrors = new Set([1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009]);
    const rateLimitErrors = new Set([1010, 1011, 1012, 1013]);
    const serverErrors = new Set([2000, 2001, 2002, 2003]);

    if (authErrors.has(errorCode)) {
      return CoinMarketCapErrorType.AUTHENTICATION;
    }

    if (rateLimitErrors.has(errorCode)) {
      return CoinMarketCapErrorType.RATE_LIMIT;
    }

    if (serverErrors.has(errorCode)) {
      return CoinMarketCapErrorType.SERVER;
    }

    return CoinMarketCapErrorType.UNKNOWN;
  }

  /**
   * Check if API error code is retryable
   */
  private isApiErrorCodeRetryable(errorCode: number): boolean {
    const retryableCodes = new Set([
      1010, // Rate limit exceeded
      2000, // Internal server error
    ]);
    return retryableCodes.has(errorCode);
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  private calculateDelay(attempt: number): number {
    const delay = Math.min(
      this.retry.initialDelayMs * Math.pow(this.retry.backoffMultiplier, attempt - 1),
      this.retry.maxDelayMs
    );
    // Add jitter to prevent thundering herd
    return delay + Math.random() * 500;
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Handle successful request
   */
  private onSuccess(): void {
    if (this.circuitState === CircuitState.HALF_OPEN) {
      this.halfOpenCallCount++;
      if (this.halfOpenCallCount >= this.circuitBreaker.halfOpenMaxCalls) {
        this.circuitState = CircuitState.CLOSED;
        this.failureCount = 0;
        logger.info('Circuit breaker recovered to CLOSED state');
      }
    } else {
      this.failureCount = 0;
    }
  }

  /**
   * Handle failed request
   */
  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.circuitBreaker.failureThreshold) {
      this.circuitState = CircuitState.OPEN;
      logger.error('Circuit breaker opened due to repeated failures', {
        failureCount: this.failureCount,
        threshold: this.circuitBreaker.failureThreshold,
      });
    }
  }

  /**
   * Get current circuit breaker state
   */
  getCircuitState(): CircuitState {
    return this.circuitState;
  }

  /**
   * Reset circuit breaker (for testing/manual recovery)
   */
  resetCircuitBreaker(): void {
    this.circuitState = CircuitState.CLOSED;
    this.failureCount = 0;
    this.lastFailureTime = 0;
    this.halfOpenCallCount = 0;
    logger.info('Circuit breaker manually reset');
  }

  /**
   * Check if service is healthy
   */
  isHealthy(): boolean {
    return this.circuitState !== CircuitState.OPEN;
  }
}
