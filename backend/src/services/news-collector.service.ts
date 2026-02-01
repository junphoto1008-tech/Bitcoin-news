import { db } from '../db/client.js';
import { news } from '../db/schema.js';
import { eq, or } from 'drizzle-orm';
import { createLogger } from '../lib/logger.js';
import type { RawNews, CollectionResult } from '../types/news.js';

const logger = createLogger('NewsCollector');

/**
 * Common cryptocurrency symbols for extraction
 *
 * Maps various representations to canonical symbols
 */
const COIN_SYMBOLS = new Set([
  // Top cryptocurrencies by market cap
  'BTC', 'ETH', 'USDT', 'BNB', 'SOL', 'XRP', 'USDC', 'ADA', 'AVAX', 'DOGE',
  'DOT', 'TRX', 'LINK', 'MATIC', 'SHIB', 'LTC', 'BCH', 'UNI', 'ATOM', 'XMR',
  'ETC', 'FIL', 'XLM', 'ICP', 'VET', 'Near', 'AAVE', 'QNT', 'FLOW', 'CAKE',
  'ALGO', 'LDO', 'APT', 'APE', 'MASK', 'PEPE', 'ARB', 'OP', 'SUI', 'SEI',
  // Additional common symbols
  'BUSD', 'DAI', 'WBTC', 'STETH', 'INJ', 'FXS', 'GMX', 'GMT', 'SAND', 'MANA',
  'AXS', 'GALA', 'ENJ', 'IMX', 'RNDR', 'THETA', 'TFUEL', 'NEO', 'ONT', 'IOTA',
  'MIOTA', 'XTZ', 'ALGO', 'EGLD', 'HNT', 'FET', 'AGIX', 'RNDR', 'LUNC', 'LUNA',
]);

/**
 * Cryptocurrency name to symbol mapping
 */
const COIN_NAME_TO_SYMBOL: Record<string, string> = {
  'bitcoin': 'BTC',
  'ethereum': 'ETH',
  'tether': 'USDT',
  'binance': 'BNB',
  'solana': 'SOL',
  'ripple': 'XRP',
  'usdc': 'USDC',
  'cardano': 'ADA',
  'avalanche': 'AVAX',
  'dogecoin': 'DOGE',
  'polkadot': 'DOT',
  'tron': 'TRX',
  'chainlink': 'LINK',
  'matic': 'MATIC',
  'shiba': 'SHIB',
  'litecoin': 'LTC',
  'uniswap': 'UNI',
  'cosmos': 'ATOM',
};

/**
 * News source interface
 *
 * Defines the contract for external news sources
 */
export interface NewsSource {
  name: string;
  fetch(): Promise<RawNews[]>;
}

/**
 * News Collector Service
 *
 * Collects cryptocurrency news from multiple sources,
 * handles duplicates, and stores in database.
 */
export class NewsCollector {
  /**
   * Collect news from a single source
   *
   * @param source - News source to collect from
   * @returns Collection result with statistics
   */
  async collectFromSingleSource(source: NewsSource): Promise<CollectionResult> {
    logger.info('Starting collection from source', { source: source.name });

    const result: CollectionResult = {
      totalCollected: 0,
      duplicatesFound: 0,
      newItems: 0,
      errors: [],
    };

    try {
      // Fetch news from source
      const rawNews = await source.fetch();
      result.totalCollected = rawNews.length;

      logger.debug('Fetched news from source', {
        source: source.name,
        count: rawNews.length,
      });

      // Process each news item
      for (const item of rawNews) {
        try {
          // Check for duplicates
          const duplicate = await this.findDuplicate(item);

          if (duplicate) {
            result.duplicatesFound++;
            logger.debug('Duplicate news found', {
              title: item.title,
              url: item.originalUrl,
            });
            continue;
          }

          // Extract related coin symbols
          const relatedCoins = this.extractCoinSymbols(
            `${item.title} ${item.content || ''}`
          );

          // Store in database
          await db.insert(news).values({
            title: item.title,
            content: item.content,
            source: item.source,
            originalUrl: item.originalUrl,
            publishedAt: item.publishedAt,
            relatedCoins,
          });

          result.newItems++;

          logger.info('New news item stored', {
            title: item.title,
            coins: relatedCoins,
          });
        } catch (error) {
          logger.error('Error processing news item', error, {
            title: item.title,
          });
        }
      }

      logger.info('Collection complete from source', {
        source: source.name,
        ...result,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push({
        source: source.name,
        error: errorMessage,
      });

      logger.error('Source collection failed', error, {
        source: source.name,
      });
    }

    return result;
  }

  /**
   * Collect news from multiple sources in parallel
   *
   * @param sources - Array of news sources
   * @returns Aggregated collection result
   */
  async collectFromMultipleSources(sources: NewsSource[]): Promise<CollectionResult> {
    logger.info('Starting collection from multiple sources', {
      count: sources.length,
    });

    const results = await Promise.all(
      sources.map((source) => this.collectFromSingleSource(source))
    );

    // Aggregate results
    const aggregated: CollectionResult = {
      totalCollected: 0,
      duplicatesFound: 0,
      newItems: 0,
      errors: [],
    };

    for (const result of results) {
      aggregated.totalCollected += result.totalCollected;
      aggregated.duplicatesFound += result.duplicatesFound;
      aggregated.newItems += result.newItems;
      aggregated.errors.push(...result.errors);
    }

    logger.info('Multi-source collection complete', {
      totalCollected: aggregated.totalCollected,
      duplicatesFound: aggregated.duplicatesFound,
      newItems: aggregated.newItems,
      errorCount: aggregated.errors.length,
    });

    return aggregated;
  }

  /**
   * Find duplicate news by URL or title
   *
   * @param item - News item to check
   * @returns Existing news item if duplicate, null otherwise
   */
  private async findDuplicate(item: RawNews): Promise<boolean> {
    try {
      // Check by original URL first (most reliable)
      if (item.originalUrl) {
        const existing = await db
          .select()
          .from(news)
          .where(eq(news.originalUrl, item.originalUrl))
          .limit(1);

        if (existing.length > 0) {
          return true;
        }
      }

      // Fallback: check by title + source combination
      const existing = await db
        .select()
        .from(news)
        .where(
          or(
            eq(news.title, item.title),
            eq(news.originalUrl, item.originalUrl)
          )
        )
        .limit(1);

      return existing.length > 0;
    } catch (error) {
      logger.error('Error checking for duplicates', error);
      return false;
    }
  }

  /**
   * Extract cryptocurrency symbols from text
   *
   * Uses pattern matching to find common crypto symbols
   * in both uppercase (BTC) and parentheses format (BTC).
   *
   * @param text - Text to extract symbols from
   * @returns Array of unique cryptocurrency symbols
   */
  extractCoinSymbols(text: string): string[] {
    if (!text) {
      return [];
    }

    const symbols = new Set<string>();

    // Pattern 1: Uppercase symbols (BTC, ETH, etc.)
    const upperCasePattern = /\b([A-Z]{2,10})\b/g;
    let matches = text.matchAll(upperCasePattern);
    for (const match of matches) {
      const symbol = match[1];
      if (COIN_SYMBOLS.has(symbol)) {
        symbols.add(symbol);
      }
    }

    // Pattern 2: Parentheses format - Bitcoin (BTC)
    const parenthesesPattern = /\(([A-Z]{2,10})\)/g;
    matches = text.matchAll(parenthesesPattern);
    for (const match of matches) {
      const symbol = match[1];
      if (COIN_SYMBOLS.has(symbol)) {
        symbols.add(symbol);
      }
    }

    // Pattern 3: Coin names (bitcoin, ethereum) -> convert to symbols
    for (const [name, symbol] of Object.entries(COIN_NAME_TO_SYMBOL)) {
      const namePattern = new RegExp(`\\b${name}\\b`, 'gi');
      if (namePattern.test(text)) {
        symbols.add(symbol);
      }
    }

    return Array.from(symbols);
  }
}
