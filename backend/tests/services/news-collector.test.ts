/**
 * Test Suite: NewsCollector Service
 *
 * Tests the news collection functionality including:
 * - Single source collection
 * - Multiple source collection
 * - Duplicate detection and removal
 * - Coin symbol extraction
 * - Error handling for API failures
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { NewsCollector, NewsSource } from '../../src/services/news-collector.service.js';
import { db } from '../../src/db/client.js';
import { news } from '../../src/db/schema.js';
import type { RawNews, CollectionResult } from '../../src/types/news.js';

// Mock database operations
vi.mock('../../src/db/client.js');
vi.mock('../../src/db/schema.js');

describe('NewsCollector', () => {
  let collector: NewsCollector;
  let mockDb: any;

  beforeEach(() => {
    collector = new NewsCollector();
    mockDb = {
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      execute: vi.fn(),
    };

    // Mock db to return empty array for duplicate check
    vi.mocked(db.select).mockReturnValue(mockDb);
    vi.mocked(db.insert).mockReturnValue(mockDb);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('collectFromSingleSource', () => {
    it('should collect news from a single source successfully', async () => {
      // Arrange
      const mockNewsItem: RawNews = {
        title: 'Bitcoin Surges to New Heights',
        content: 'Bitcoin has reached a new all-time high...',
        source: 'TestNewsAPI',
        originalUrl: 'https://example.com/btc-surge',
        publishedAt: new Date('2024-01-15T10:00:00Z'),
      };

      const mockSource: NewsSource = {
        name: 'TestNewsAPI',
        fetch: async () => [mockNewsItem],
      };

      // Mock database operations
      mockDb.limit.mockResolvedValue([]);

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
      const mockNewsItem: RawNews = {
        title: 'First Collection',
        content: 'Original content',
        source: 'TestNewsAPI',
        originalUrl: duplicateUrl,
        publishedAt: new Date(),
      };

      const mockSource: NewsSource = {
        name: 'TestNewsAPI',
        fetch: async () => [mockNewsItem],
      };

      // Mock database to return duplicate on first call, empty on second
      mockDb.limit
        .mockResolvedValueOnce([]) // First call - no duplicate
        .mockResolvedValueOnce([{ id: '1' }]); // Second call - duplicate found

      // First collection
      await collector.collectFromSingleSource(mockSource);

      // Act - Second collection with same URL
      const result = await collector.collectFromSingleSource(mockSource);

      // Assert
      expect(result.totalCollected).toBe(1);
      expect(result.newItems).toBe(0);
      expect(result.duplicatesFound).toBe(1);
    });

    it('should detect duplicate by title when URL is null', async () => {
      // Arrange
      const mockNewsItem: RawNews = {
        title: 'Duplicate Title',
        content: 'Content',
        source: 'TestNewsAPI',
        originalUrl: null,
        publishedAt: new Date(),
      };

      const mockSource: NewsSource = {
        name: 'TestNewsAPI',
        fetch: async () => [mockNewsItem],
      };

      // Mock database to return existing news with same title
      mockDb.limit.mockResolvedValue([{ id: '1', title: 'Duplicate Title' }]);

      // Act
      const result = await collector.collectFromSingleSource(mockSource);

      // Assert
      expect(result.duplicatesFound).toBe(1);
      expect(result.newItems).toBe(0);
    });

    it('should handle API failures gracefully', async () => {
      // Arrange
      const failingSource: NewsSource = {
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

    it('should handle empty news array', async () => {
      // Arrange
      const mockSource: NewsSource = {
        name: 'EmptyAPI',
        fetch: async () => [],
      };

      // Act
      const result = await collector.collectFromSingleSource(mockSource);

      // Assert
      expect(result.totalCollected).toBe(0);
      expect(result.newItems).toBe(0);
      expect(result.duplicatesFound).toBe(0);
    });
  });

  describe('collectFromMultipleSources', () => {
    it('should collect from multiple sources in parallel', async () => {
      // Arrange
      const sources: NewsSource[] = [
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

      mockDb.limit.mockResolvedValue([]);

      // Act
      const result = await collector.collectFromMultipleSources(sources);

      // Assert
      expect(result.totalCollected).toBe(2);
      expect(result.newItems).toBe(2);
      expect(result.errors).toHaveLength(0);
    });

    it('should continue collecting even if one source fails', async () => {
      // Arrange
      const sources: NewsSource[] = [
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

      mockDb.limit.mockResolvedValue([]);

      // Act
      const result = await collector.collectFromMultipleSources(sources);

      // Assert
      expect(result.totalCollected).toBe(1);
      expect(result.newItems).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].source).toBe('FailingSource');
    });

    it('should aggregate results from all sources correctly', async () => {
      // Arrange
      const sources: NewsSource[] = [
        {
          name: 'Source1',
          fetch: async () => [
            { title: 'News 1', content: '', source: 'S1', originalUrl: 'url1', publishedAt: null },
            { title: 'News 2', content: '', source: 'S1', originalUrl: 'url2', publishedAt: null },
          ],
        },
        {
          name: 'Source2',
          fetch: async () => [
            { title: 'News 3', content: '', source: 'S2', originalUrl: 'url3', publishedAt: null },
          ],
        },
      ];

      // Mock duplicate found for one news item
      mockDb.limit.mockResolvedValueOnce([{ id: '1' }]).mockResolvedValue([]);

      // Act
      const result = await collector.collectFromMultipleSources(sources);

      // Assert
      expect(result.totalCollected).toBe(3);
      expect(result.duplicatesFound).toBe(1);
      expect(result.newItems).toBe(2);
    });
  });

  describe('extractCoinSymbols', () => {
    it('should extract uppercase cryptocurrency symbols', () => {
      // Arrange
      const text = 'BTC and ETH are both surging. SOL also shows strength.';

      // Act
      const symbols = collector.extractCoinSymbols(text);

      // Assert
      expect(symbols).toContain('BTC');
      expect(symbols).toContain('ETH');
      expect(symbols).toContain('SOL');
    });

    it('should extract symbols from parentheses format', () => {
      // Arrange
      const text = 'Bitcoin (BTC) and Ethereum (ETH) are both surging.';

      // Act
      const symbols = collector.extractCoinSymbols(text);

      // Assert
      expect(symbols).toContain('BTC');
      expect(symbols).toContain('ETH');
    });

    it('should extract coin names and convert to symbols', () => {
      // Arrange
      const text = 'bitcoin and ethereum are both surging today';

      // Act
      const symbols = collector.extractCoinSymbols(text);

      // Assert
      expect(symbols).toContain('BTC');
      expect(symbols).toContain('ETH');
    });

    it('should handle mixed formats', () => {
      // Arrange
      const text = 'Investors are bullish on Bitcoin BTC, Ethereum (ETH), and Solana SOL.';

      // Act
      const symbols = collector.extractCoinSymbols(text);

      // Assert
      expect(symbols.length).toBeGreaterThanOrEqual(3);
      expect(symbols).toContain('BTC');
      expect(symbols).toContain('ETH');
      expect(symbols).toContain('SOL');
    });

    it('should return empty array for empty or null input', () => {
      // Act & Assert
      expect(collector.extractCoinSymbols('')).toEqual([]);
      expect(collector.extractCoinSymbols(' ')).toEqual([]);
    });

    it('should only include known cryptocurrency symbols', () => {
      // Arrange
      const text = 'BTC ETH INVALID NOTACOIN XYZ';

      // Act
      const symbols = collector.extractCoinSymbols(text);

      // Assert
      expect(symbols).toContain('BTC');
      expect(symbols).toContain('ETH');
      expect(symbols).not.toContain('INVALID');
      expect(symbols).not.toContain('NOTACOIN');
      expect(symbols).not.toContain('XYZ');
    });

    it('should remove duplicate symbols', () => {
      // Arrange
      const text = 'BTC BTC BTC ETH ETH';

      // Act
      const symbols = collector.extractCoinSymbols(text);

      // Assert
      expect(symbols.filter((s) => s === 'BTC')).toHaveLength(1);
      expect(symbols.filter((s) => s === 'ETH')).toHaveLength(1);
    });
  });

  describe('edge cases', () => {
    it('should handle news with null content', async () => {
      // Arrange
      const mockSource: NewsSource = {
        name: 'TestAPI',
        fetch: async () => [
          {
            title: 'Test News',
            content: null,
            source: 'TestAPI',
            originalUrl: 'https://test.com/news',
            publishedAt: new Date(),
          },
        ],
      };

      mockDb.limit.mockResolvedValue([]);

      // Act & Assert - Should not throw
      const result = await collector.collectFromSingleSource(mockSource);
      expect(result.totalCollected).toBe(1);
    });

    it('should handle news with null publishedAt', async () => {
      // Arrange
      const mockSource: NewsSource = {
        name: 'TestAPI',
        fetch: async () => [
          {
            title: 'Test News',
            content: 'Content',
            source: 'TestAPI',
            originalUrl: 'https://test.com/news',
            publishedAt: null,
          },
        ],
      };

      mockDb.limit.mockResolvedValue([]);

      // Act & Assert - Should not throw
      const result = await collector.collectFromSingleSource(mockSource);
      expect(result.totalCollected).toBe(1);
    });
  });
});
