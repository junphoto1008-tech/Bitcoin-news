/**
 * Free Crypto News API Service
 *
 * Fetches news from the free crypto news API.
 * Source: https://github.com/nirholas/free-crypto-news
 */

import { createLogger } from '../../lib/logger.js';
import type { RawNews } from '../../types/news.js';

const logger = createLogger('CryptoNewsAPI');

/**
 * Raw news item from the API
 */
interface APINewsItem {
  title: string;
  description: string;
  url: string;
  source: string;
  published_at: string;
  thumbnail?: string;
}

/**
 * API Response structure
 */
interface APIResponse {
  success: boolean;
  data: APINewsItem[];
  message?: string;
}

/**
 * CryptoNewsAPI Service Configuration
 */
export interface CryptoNewsAPIConfig {
  baseURL?: string;
  timeout?: number;
}

/**
 * CryptoNewsAPI Service
 *
 * Fetches cryptocurrency news from the free crypto news API.
 * This API provides news from multiple sources without authentication.
 */
export class CryptoNewsAPI {
  private baseURL: string;
  private timeout: number;

  constructor(config: CryptoNewsAPIConfig = {}) {
    this.baseURL = config.baseURL || 'https://api.nirholas.site/v1/crypto/news';
    this.timeout = config.timeout || 10000;
  }

  /**
   * Fetch news from the API
   *
   * @returns Array of raw news items
   */
  async fetch(limit: number = 20): Promise<RawNews[]> {
    const startTime = Date.now();

    try {
      logger.info('Fetching news from CryptoNewsAPI', { limit });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const url = new URL(this.baseURL);
      url.searchParams.set('limit', limit.toString());

      const response = await fetch(url.toString(), {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API returned ${response.status}: ${response.statusText}`);
      }

      const data = await response.json() as APIResponse;

      if (!data.success) {
        throw new Error(data.message || 'API request failed');
      }

      const newsItems = this.transformToRawNews(data.data);

      logger.info('Successfully fetched news from CryptoNewsAPI', {
        count: newsItems.length,
        duration: Date.now() - startTime,
      });

      return newsItems;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        logger.error('CryptoNewsAPI request timeout', error);
        throw new Error('Request timeout - API took too long to respond');
      }

      logger.error('Error fetching from CryptoNewsAPI', error);
      throw error;
    }
  }

  /**
   * Transform API response to RawNews format
   */
  private transformToRawNews(items: APINewsItem[]): RawNews[] {
    return items
      .filter((item) => this.isValidNewsItem(item))
      .map((item) => ({
        title: this.cleanTitle(item.title),
        content: item.description || null,
        source: `CryptoNewsAPI-${item.source}`,
        originalUrl: item.url,
        publishedAt: this.parseDate(item.published_at),
      }));
  }

  /**
   * Validate news item has required fields
   */
  private isValidNewsItem(item: APINewsItem): boolean {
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
      .substring(0, 500); // Limit title length
  }

  /**
   * Parse date string to Date object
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
