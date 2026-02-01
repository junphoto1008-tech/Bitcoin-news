/**
 * CoinMarketCap News API Service
 *
 * Fetches news from CoinMarketCap's official news API.
 * Requires API key for authentication.
 */

import { createLogger } from '../../lib/logger.js';
import type { RawNews } from '../../types/news.js';

const logger = createLogger('CoinMarketCapNews');

/**
 * Raw news item from CoinMarketCap API
 */
interface CMCNwsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  createdAt: string;
  subTitle?: string;
  meta?: {
    sourceDomain: string;
  };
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
  data: CMCNwsItem[];
}

/**
 * CoinMarketCap News API Configuration
 */
export interface CoinMarketCapNewsConfig {
  apiKey: string;
  baseURL?: string;
  timeout?: number;
}

/**
 * CoinMarketCap News API Service
 *
 * Fetches cryptocurrency news from CoinMarketCap's official news API.
 * Requires a valid API key from https://coinmarketcap.com/api/
 */
export class CoinMarketCapNews {
  private readonly apiKey: string;
  private baseURL: string;
  private timeout: number;

  constructor(config: CoinMarketCapNewsConfig) {
    if (!config.apiKey) {
      throw new Error('CoinMarketCap API key is required');
    }

    this.apiKey = config.apiKey;
    this.baseURL = config.baseURL || 'https://pro-api.coinmarketcap.com/v1';
    this.timeout = config.timeout || 10000;
  }

  /**
   * Fetch latest news from CoinMarketCap
   *
   * @param limit - Number of news items to fetch (max: 100)
   * @returns Array of raw news items
   */
  async fetch(limit: number = 20): Promise<RawNews[]> {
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
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Invalid CoinMarketCap API key');
        } else if (response.status === 429) {
          throw new Error('CoinMarketCap API rate limit exceeded');
        }
        throw new Error(`API returned ${response.status}: ${response.statusText}`);
      }

      const data = await response.json() as CMCNewsResponse;

      if (data.status.error_code !== 0) {
        throw new Error(
          `CoinMarketCap API error: ${data.status.error_message} (${data.status.error_code})`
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
      if (error instanceof Error && error.name === 'AbortError') {
        logger.error('CoinMarketCap API request timeout', error);
        throw new Error('Request timeout - API took too long to respond');
      }

      logger.error('Error fetching from CoinMarketCap', error);
      throw error;
    }
  }

  /**
   * Transform API response to RawNews format
   */
  private transformToRawNews(items: CMCNwsItem[]): RawNews[] {
    return items
      .filter((item) => this.isValidNewsItem(item))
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
  private isValidNewsItem(item: CMCNwsItem): boolean {
    return !!(
      item.title &&
      item.title.trim().length > 0 &&
      item.url &&
      item.url.trim().length > 0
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
}
