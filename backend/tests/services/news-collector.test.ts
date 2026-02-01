import { describe, it, expect, beforeEach, mock } from 'bun:test';
import { NewsCollector } from '../../src/services/news-collector.service';
import { db } from '../../src/db/client';
import { news } from '../../src/db/schema';
import { eq } from 'drizzle-orm';

/**
 * Test Suite: NewsCollector Service
 *
 * Tests the news collection functionality including:
 * - Single source collection
 * - Multiple source collection
 * - Duplicate detection and removal
 * - Error handling for API failures
 */

describe('NewsCollector', () => {
  let collector: NewsCollector;

  beforeEach(() => {
    collector = new NewsCollector();
  });

  describe('collectFromSingleSource', () => {
    it('should collect news from a single source successfully', async () => {
      // Arrange
      const mockSource = {
        name: 'TestNewsAPI',
        fetch: async () => [
          {
            title: 'Bitcoin Surges to New Heights',
            content: 'Bitcoin has reached a new all-time high...',
            source: 'TestNewsAPI',
            originalUrl: 'https://example.com/btc-surge',
            publishedAt: new Date('2024-01-15T10:00:00Z'),
          },
        ],
      };

      // Act
      const result = await collector.collectFromSingleSource(mockSource);

      // Assert
      expect(result.totalCollected).toBe(1);
      expect(result.newItems).toBe(1);
      expect(result.duplicatesFound).toBe(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect duplicate news by URL', async () => {
      // Arrange
      const duplicateUrl = 'https://example.com/duplicate-news';
      const mockSource = {
        name: 'TestNewsAPI',
        fetch: async () => [
          {
            title: 'First Collection',
            content: 'Original content',
            source: 'TestNewsAPI',
            originalUrl: duplicateUrl,
            publishedAt: new Date(),
          },
        ],
      };

      // First collection
      await collector.collectFromSingleSource(mockSource);

      // Act - Second collection with same URL
      const result = await collector.collectFromSingleSource(mockSource);

      // Assert
      expect(result.totalCollected).toBe(1);
      expect(result.newItems).toBe(0);
      expect(result.duplicatesFound).toBe(1);
    });

    it('should handle API failures gracefully', async () => {
      // Arrange
      const failingSource = {
        name: 'FailingAPI',
        fetch: async () => {
          throw new Error('API connection timeout');
        },
      };

      // Act
      const result = await collector.collectFromSingleSource(failingSource);

      // Assert
      expect(result.totalCollected).toBe(0);
      expect(result.newItems).toBe(0);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].source).toBe('FailingAPI');
      expect(result.errors[0].error).toContain('timeout');
    });
  });

  describe('collectFromMultipleSources', () => {
    it('should collect from multiple sources in parallel', async () => {
      // Arrange
      const sources = [
        {
          name: 'Source1',
          fetch: async () => [
            {
              title: 'News from Source 1',
              content: 'Content 1',
              source: 'Source1',
              originalUrl: 'https://source1.com/news1',
              publishedAt: new Date(),
            },
          ],
        },
        {
          name: 'Source2',
          fetch: async () => [
            {
              title: 'News from Source 2',
              content: 'Content 2',
              source: 'Source2',
              originalUrl: 'https://source2.com/news2',
              publishedAt: new Date(),
            },
          ],
        },
      ];

      // Act
      const result = await collector.collectFromMultipleSources(sources);

      // Assert
      expect(result.totalCollected).toBe(2);
      expect(result.newItems).toBe(2);
    });

    it('should continue collecting even if one source fails', async () => {
      // Arrange
      const sources = [
        {
          name: 'WorkingSource',
          fetch: async () => [
            {
              title: 'Valid News',
              content: 'Content',
              source: 'WorkingSource',
              originalUrl: 'https://working.com/news',
              publishedAt: new Date(),
            },
          ],
        },
        {
          name: 'FailingSource',
          fetch: async () => {
            throw new Error('Source unavailable');
          },
        },
      ];

      // Act
      const result = await collector.collectFromMultipleSources(sources);

      // Assert
      expect(result.totalCollected).toBe(1);
      expect(result.newItems).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].source).toBe('FailingSource');
    });
  });

  describe('extractCoinSymbols', () => {
    it('should extract common cryptocurrency symbols', () => {
      // Arrange
      const text = 'Bitcoin (BTC) and Ethereum (ETH) are both surging. SOL also shows strength.';

      // Act
      const symbols = collector.extractCoinSymbols(text);

      // Assert
      expect(symbols).toContain('BTC');
      expect(symbols).toContain('ETH');
      expect(symbols).toContain('SOL');
    });

    it('should be case-insensitive when extracting symbols', () => {
      // Arrange
      const text = 'btc, BTC, Btc should all be detected';

      // Act
      const symbols = collector.extractCoinSymbols(text);

      // Assert
      expect(symbols).toContain('BTC');
    });

    it('should extract symbols from parentheses and text', () => {
      // Arrange
      const text = 'Investors are bullish on Bitcoin BTC, Ethereum (ETH), and Solana SOL.';

      // Act
      const symbols = collector.extractCoinSymbols(text);

      // Assert
      expect(symbols.length).toBeGreaterThanOrEqual(3);
      expect(symbols).toContain('BTC');
    });
  });
});
