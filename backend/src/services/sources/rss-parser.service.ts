/**
 * RSS Parser Service
 *
 * Fetches and parses cryptocurrency news from various RSS feeds.
 * Supports multiple RSS sources including Cointelegraph, CoinDesk, etc.
 */

import Parser from 'rss-parser';
import { createLogger } from '../../lib/logger.js';
import type { RawNews } from '../../types/news.js';

const logger = createLogger('RSSParser');

/**
 * RSS Feed Configuration
 */
export interface RSSFeedConfig {
  name: string;
  url: string;
  enabled?: boolean;
}

/**
 * Retry configuration for network requests
 */
export interface RetryConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

/**
 * Cache entry for fetched feeds
 */
interface CacheEntry {
  timestamp: number;
  items: RawNews[];
}

/**
 * Default retry configuration
 */
const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
};

/**
 * Default cache TTL in milliseconds (5 minutes)
 */
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Common crypto news RSS feeds
 */
export const DEFAULT_RSS_FEEDS: RSSFeedConfig[] = [
  {
    name: 'Cointelegraph',
    url: 'https://cointelegraph.com/rss',
    enabled: true,
  },
  {
    name: 'CoinDesk',
    url: 'https://www.coindesk.com/arc/outboundfeeds/rss/',
    enabled: true,
  },
  {
    name: 'CryptoSlate',
    url: 'https://cryptoslate.com/feed/',
    enabled: true,
  },
  {
    name: 'Bitcoin Magazine',
    url: 'https://bitcoinmagazine.com/.rss/full/',
    enabled: true,
  },
  {
    name: 'Decrypt',
    url: 'https://decrypt.co/feed',
    enabled: true,
  },
  {
    name: 'The Block',
    url: 'https://www.theblockcrypto.com/rss.xml',
    enabled: true,
  },
  {
    name: 'Bitcoin.com News',
    url: 'https://news.bitcoin.com/feed/',
    enabled: true,
  },
];

/**
 * RSS Parser Service Options
 */
export interface RSSParserOptions {
  feeds?: RSSFeedConfig[];
  timeout?: number;
  maxItems?: number;
  retryConfig?: RetryConfig;
  cacheTtlMs?: number;
}

/**
 * RSS Parser Service
 *
 * Fetches and parses cryptocurrency news from RSS feeds.
 * Uses the rss-parser library for feed parsing with caching and retry logic.
 */
export class RSSNewsParser {
  private parser: Parser;
  private feeds: RSSFeedConfig[];
  private timeout: number;
  private maxItems: number;
  private retryConfig: RetryConfig;
  private cacheTtlMs: number;
  private cache: Map<string, CacheEntry>;

  constructor(options: RSSParserOptions = {}) {
    this.parser = new Parser({
      timeout: options.timeout || 10000,
      customFields: {
        item: [
          ['media:content', 'media'],
          ['enclosure', 'enclosure'],
          ['description', 'description'],
          ['content:encoded', 'content'],
        ],
      },
    }) as Parser & {
      parseURL: (url: string) => Promise<Parser.Output<{ 'content:encoded'?: string } & Parser.Item>>;
    };

    this.feeds = options.feeds || DEFAULT_RSS_FEEDS;
    this.timeout = options.timeout || 10000;
    this.maxItems = options.maxItems || 50;
    this.retryConfig = options.retryConfig || DEFAULT_RETRY_CONFIG;
    this.cacheTtlMs = options.cacheTtlMs || DEFAULT_CACHE_TTL_MS;
    this.cache = new Map();
  }

  /**
   * Fetch news from all configured RSS feeds
   *
   * @returns Array of raw news items from all feeds
   */
  async fetch(): Promise<RawNews[]> {
    const startTime = Date.now();
    const enabledFeeds = this.feeds.filter((feed) => feed.enabled !== false);

    logger.info('Fetching RSS feeds', { feedCount: enabledFeeds.length });

    try {
      const results = await Promise.allSettled(
        enabledFeeds.map((feed) => this.fetchSingleFeedWithCache(feed))
      );

      const allNews: RawNews[] = [];

      for (const result of results) {
        if (result.status === 'fulfilled') {
          allNews.push(...result.value);
        } else {
          logger.error('Failed to fetch RSS feed', result.reason);
        }
      }

      // Sort by publication date (newest first) and limit
      const sortedNews = allNews
        .sort((a, b) => {
          const dateA = a.publishedAt?.getTime() || 0;
          const dateB = b.publishedAt?.getTime() || 0;
          return dateB - dateA;
        })
        .slice(0, this.maxItems);

      logger.info('Successfully fetched RSS news', {
        totalItems: allNews.length,
        returnedItems: sortedNews.length,
        duration: Date.now() - startTime,
      });

      return sortedNews;
    } catch (error) {
      logger.error('Error fetching RSS feeds', error);
      throw error;
    }
  }

  /**
   * Fetch from a single feed with caching support
   */
  private async fetchSingleFeedWithCache(feed: RSSFeedConfig): Promise<RawNews[]> {
    const cacheKey = feed.url;
    const cached = this.cache.get(cacheKey);

    // Return cached data if still valid
    if (cached && Date.now() - cached.timestamp < this.cacheTtlMs) {
      logger.debug('Using cached RSS feed', { name: feed.name });
      return cached.items;
    }

    // Fetch fresh data
    const items = await this.fetchSingleFeedWithRetry(feed);

    // Update cache
    this.cache.set(cacheKey, {
      timestamp: Date.now(),
      items,
    });

    return items;
  }

  /**
   * Fetch from a single feed with retry logic
   */
  private async fetchSingleFeedWithRetry(feed: RSSFeedConfig): Promise<RawNews[]> {
    let lastError: Error | null = null;
    let delay = this.retryConfig.initialDelayMs;

    for (let attempt = 1; attempt <= this.retryConfig.maxAttempts; attempt++) {
      try {
        return await this.fetchSingleFeed(feed);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        if (attempt < this.retryConfig.maxAttempts) {
          logger.warn('RSS feed fetch failed, retrying', {
            name: feed.name,
            attempt,
            maxAttempts: this.retryConfig.maxAttempts,
            delay,
          });

          await this.sleep(delay);
          delay = Math.min(delay * this.retryConfig.backoffMultiplier, this.retryConfig.maxDelayMs);
        }
      }
    }

    logger.error('RSS feed fetch failed after all retries', {
      name: feed.name,
      error: lastError?.message,
    });

    return [];
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Fetch news from a single RSS feed with timeout handling
   */
  private async fetchSingleFeed(feed: RSSFeedConfig): Promise<RawNews[]> {
    try {
      logger.debug('Fetching RSS feed', { name: feed.name, url: feed.url });

      // Wrap parseURL with timeout
      const feedData = await Promise.race([
        this.parser.parseURL(feed.url),
        this.createTimeoutPromise(this.timeout),
      ]);

      if (!feedData) {
        logger.warn('RSS feed timeout', { name: feed.name, timeout: this.timeout });
        throw new Error(`Feed fetch timeout after ${this.timeout}ms`);
      }

      if (!feedData.items || feedData.items.length === 0) {
        logger.warn('Empty RSS feed', { name: feed.name });
        return [];
      }

      const newsItems = feedData.items
        .filter((item) => this.isValidItem(item as Parser.Item))
        .map((item) => this.transformToRawNews(item as Parser.Item & { 'content:encoded'?: string }, feed.name));

      logger.debug('Fetched items from RSS feed', {
        name: feed.name,
        count: newsItems.length,
      });

      return newsItems;
    } catch (error) {
      // Re-throw timeout errors for retry logic
      if (error instanceof Error && error.message.includes('timeout')) {
        throw error;
      }

      // Log and return empty for other errors
      logger.error('Error fetching RSS feed', error, { name: feed.name, url: feed.url });
      return [];
    }
  }

  /**
   * Create a timeout promise
   */
  private createTimeoutPromise(ms: number): Promise<null> {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`Request timeout after ${ms}ms`)), ms);
    });
  }

  /**
   * Validate RSS item has required fields
   */
  private isValidItem(item: Parser.Item): boolean {
    return !!(item.title && item.link);
  }

  /**
   * Transform RSS item to RawNews format
   */
  private transformToRawNews(item: Parser.Item & { 'content:encoded'?: string; description?: string; content?: string }, sourceName: string): RawNews {
    // Extract content from various fields
    let content: string | null = null;

    if (item['content:encoded']) {
      content = this.stripHtml(item['content:encoded']);
    } else if (item.content) {
      content = this.stripHtml(item.content);
    } else if (item.description) {
      content = this.stripHtml(item.description);
    }

    // Limit content length
    if (content && content.length > 5000) {
      content = content.substring(0, 5000);
    }

    return {
      title: this.cleanTitle(item.title || ''),
      content,
      source: `RSS-${sourceName}`,
      originalUrl: item.link || '',
      publishedAt: this.parseDate(item.pubDate || item.isoDate),
    };
  }

  /**
   * Clean and normalize title
   */
  private cleanTitle(title: string): string {
    return title
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .substring(0, 500);
  }

  /**
   * Strip HTML tags from content
   */
  private stripHtml(html: string): string {
    return html
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      .replace(/<style[^>]*>.*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Parse date string to Date object
   */
  private parseDate(dateString?: string): Date | null {
    if (!dateString) {
      return null;
    }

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
   * Add a new RSS feed to the configuration
   */
  addFeed(feed: RSSFeedConfig): void {
    this.feeds.push(feed);
    logger.info('Added new RSS feed', { name: feed.name });
  }

  /**
   * Remove an RSS feed by name
   */
  removeFeed(name: string): boolean {
    const initialLength = this.feeds.length;
    this.feeds = this.feeds.filter((feed) => feed.name !== name);

    if (this.feeds.length < initialLength) {
      logger.info('Removed RSS feed', { name });
      return true;
    }

    return false;
  }

  /**
   * Get list of configured feeds
   */
  getFeeds(): RSSFeedConfig[] {
    return [...this.feeds];
  }

  /**
   * Enable a feed by name
   */
  enableFeed(name: string): boolean {
    const feed = this.feeds.find((f) => f.name === name);
    if (feed) {
      feed.enabled = true;
      logger.info('Enabled RSS feed', { name });
      return true;
    }
    return false;
  }

  /**
   * Disable a feed by name
   */
  disableFeed(name: string): boolean {
    const feed = this.feeds.find((f) => f.name === name);
    if (feed) {
      feed.enabled = false;
      logger.info('Disabled RSS feed', { name });
      return true;
    }
    return false;
  }

  /**
   * Clear the feed cache
   */
  clearCache(): void {
    this.cache.clear();
    logger.info('Cleared RSS feed cache');
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}
