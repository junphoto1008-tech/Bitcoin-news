/**
 * Test Suite: News API Routes
 *
 * Integration tests for the news API endpoints including:
 * - GET /api/news - List news with pagination and filters
 * - GET /api/news/:id - Get single news item
 * - POST /api/news/collect - Trigger news collection
 * - POST /api/news/aggregate - Run aggregation pipeline
 * - POST /api/news/summarize/:id - Generate AI summary
 * - GET /api/news/summary - Get daily/weekly summary
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { db } from '../../src/db/client.js';
import { news } from '../../src/db/schema.js';

// Mock database operations
vi.mock('../../src/db/client.js', () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    offset: vi.fn().mockReturnThis(),
  },
}));

// Mock services
vi.mock('../../src/services/news-collector.service.js', () => ({
  NewsCollector: vi.fn().mockImplementation(() => ({
    collectFromSingleSource: vi.fn().mockResolvedValue({
      totalCollected: 1,
      newItems: 1,
      duplicatesFound: 0,
      errors: [],
    }),
    collectFromMultipleSources: vi.fn().mockResolvedValue({
      totalCollected: 5,
      newItems: 5,
      duplicatesFound: 0,
      errors: [],
    }),
  })),
}));

vi.mock('../../src/services/ai-summary.service.js', () => ({
  AISummaryService: vi.fn().mockImplementation(() => ({
    generateSummary: vi.fn().mockResolvedValue({
      summary: '테스트 요약입니다.',
      relatedCoins: ['BTC'],
      category: 'market',
    }),
  })),
}));

vi.mock('../../src/services/news-aggregator.service.js', () => ({
  NewsAggregatorService: vi.fn().mockImplementation(() => ({
    aggregate: vi.fn().mockResolvedValue({
      totalCollected: 5,
      newItems: 5,
      summarized: 5,
      blogPostsCreated: 0,
      notificationsSent: 0,
      volumeSurges: 0,
    }),
    getStatus: vi.fn().mockReturnValue({
      isRunning: false,
      lastCollection: null,
      lastAggregation: null,
    }),
    getBlogGenerator: vi.fn().mockReturnValue(null),
    getVolumeMonitor: vi.fn().mockReturnValue(null),
    startVolumeMonitor: vi.fn(),
    stopVolumeMonitor: vi.fn(),
  })),
}));

vi.mock('../../src/lib/env.js', () => ({
  config: {
    DATABASE_URL: 'test-db-url',
    NODE_ENV: 'test',
    OPENAI_API_KEY: 'test-key',
    TELEGRAM_BOT_TOKEN: 'test-token',
    COINMARKETCAP_API_KEY: 'test-cmc-key',
  },
}));

describe('News API Routes', () => {
  let app: Hono;
  let mockDb: any;

  beforeEach(async () => {
    // Import app after mocks are set up
    const newsRoutes = await import('../../src/routes/news.js');
    app = newsRoutes.default;

    mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      offset: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
    };

    vi.mocked(db.select).mockReturnValue(mockDb);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/news', () => {
    it('should return paginated news list', async () => {
      // Arrange
      const mockNewsList = [
        {
          id: '1',
          title: 'Bitcoin News',
          content: 'Content',
          source: 'Test',
          publishedAt: new Date(),
        },
        {
          id: '2',
          title: 'Ethereum News',
          content: 'Content',
          source: 'Test',
          publishedAt: new Date(),
        },
      ];

      mockDb.offset.mockResolvedValue(mockNewsList);

      // Mock count query
      mockDb.limit
        .mockResolvedValueOnce([{ count: 2 }])
        .mockResolvedValueOnce(mockNewsList);

      // Act
      const response = await app.request('/api/news?page=1&limit=20');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.data).toBeDefined();
      expect(data.pagination).toBeDefined();
      expect(data.pagination.total).toBe(2);
    });

    it('should handle pagination parameters', async () => {
      // Arrange
      mockDb.limit
        .mockResolvedValueOnce([{ count: 100 }])
        .mockResolvedValueOnce([]);

      // Act
      const response = await app.request('/api/news?page=2&limit=10');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.pagination.page).toBe(2);
      expect(data.pagination.limit).toBe(10);
    });

    it('should filter by category', async () => {
      // Arrange
      mockDb.limit
        .mockResolvedValueOnce([{ count: 1 }])
        .mockResolvedValueOnce([]);

      // Act
      const response = await app.request('/api/news?category=regulation');

      // Assert
      expect(response.status).toBe(200);
      expect(db.where).toHaveBeenCalled();
    });

    it('should filter by coin', async () => {
      // Arrange
      mockDb.limit
        .mockResolvedValueOnce([{ count: 1 }])
        .mockResolvedValueOnce([]);

      // Act
      const response = await app.request('/api/news?coin=BTC');

      // Assert
      expect(response.status).toBe(200);
    });

    it('should filter by date range', async () => {
      // Arrange
      mockDb.limit
        .mockResolvedValueOnce([{ count: 1 }])
        .mockResolvedValueOnce([]);

      // Act
      const response = await app.request(
        '/api/news?startDate=2024-01-01T00:00:00Z&endDate=2024-01-31T23:59:59Z'
      );

      // Assert
      expect(response.status).toBe(200);
    });

    it('should handle empty results', async () => {
      // Arrange
      mockDb.limit
        .mockResolvedValueOnce([{ count: 0 }])
        .mockResolvedValueOnce([]);

      // Act
      const response = await app.request('/api/news');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.data).toEqual([]);
      expect(data.pagination.total).toBe(0);
    });

    it('should return 500 on database error', async () => {
      // Arrange
      mockDb.limit.mockRejectedValue(new Error('Database error'));

      // Act
      const response = await app.request('/api/news');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(500);
      expect(data.error).toContain('Failed to fetch');
    });
  });

  describe('GET /api/news/:id', () => {
    it('should return single news item', async () => {
      // Arrange
      const mockNews = {
        id: '123',
        title: 'Bitcoin Reaches ATH',
        content: 'Bitcoin content',
        source: 'CryptoNewsAPI',
        publishedAt: new Date(),
        createdAt: new Date(),
      };

      mockDb.limit.mockResolvedValue([mockNews]);

      // Act
      const response = await app.request('/api/news/123');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.id).toBe('123');
      expect(data.title).toBe('Bitcoin Reaches ATH');
    });

    it('should return 404 for non-existent news', async () => {
      // Arrange
      mockDb.limit.mockResolvedValue([]);

      // Act
      const response = await app.request('/api/news/non-existent');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(404);
      expect(data.error).toContain('not found');
    });

    it('should return 500 on database error', async () => {
      // Arrange
      mockDb.limit.mockRejectedValue(new Error('Database error'));

      // Act
      const response = await app.request('/api/news/123');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(500);
      expect(data.error).toContain('Failed to fetch');
    });
  });

  describe('POST /api/news/collect', () => {
    it('should trigger news collection', async () => {
      // Act
      const response = await app.request('/api/news/collect', {
        method: 'POST',
      });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.totalCollected).toBeDefined();
      expect(data.newItems).toBeDefined();
    });

    it('should handle collection errors', async () => {
      // Arrange
      const { NewsCollector } = await import('../../src/services/news-collector.service.js');
      vi.mocked(NewsCollector).mockImplementationOnce(() => ({
        collectFromMultipleSources: vi.fn().mockRejectedValue(new Error('API Error')),
      } as any));

      // Act
      const response = await app.request('/api/news/collect', {
        method: 'POST',
      });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(500);
      expect(data.error).toContain('failed');
    });
  });

  describe('POST /api/news/aggregate', () => {
    it('should run aggregation pipeline', async () => {
      // Act
      const response = await app.request('/api/news/aggregate', {
        method: 'POST',
      });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.totalCollected).toBeDefined();
      expect(data.summarized).toBeDefined();
    });

    it('should handle aggregation errors', async () => {
      // Arrange
      const { NewsAggregatorService } = await import('../../src/services/news-aggregator.service.js');
      vi.mocked(NewsAggregatorService).mockImplementationOnce(() => ({
        aggregate: vi.fn().mockRejectedValue(new Error('Aggregation failed')),
      } as any));

      // Act
      const response = await app.request('/api/news/aggregate', {
        method: 'POST',
      });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(500);
      expect(data.error).toContain('failed');
    });
  });

  describe('POST /api/news/summarize/:id', () => {
    it('should generate AI summary for news item', async () => {
      // Arrange
      const mockNews = {
        id: '123',
        title: 'Bitcoin News',
        content: 'Bitcoin content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: null,
        relatedCoins: [],
        postedAt: null,
      };

      mockDb.limit.mockResolvedValueOnce([mockNews]);

      // Act
      const response = await app.request('/api/news/summarize/123', {
        method: 'POST',
      });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.summary).toBeDefined();
      expect(data.relatedCoins).toBeDefined();
      expect(data.category).toBeDefined();
    });

    it('should return existing summary if already generated', async () => {
      // Arrange
      const mockNews = {
        id: '123',
        title: 'Bitcoin News',
        content: 'Bitcoin content',
        summary: 'Existing summary',
        relatedCoins: ['BTC'],
        category: 'market',
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        postedAt: null,
      };

      mockDb.limit.mockResolvedValue([mockNews]);

      // Act
      const response = await app.request('/api/news/summarize/123', {
        method: 'POST',
      });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.summary).toBe('Existing summary');
      expect(data.message).toContain('Already summarized');
    });

    it('should return 404 for non-existent news', async () => {
      // Arrange
      mockDb.limit.mockResolvedValue([]);

      // Act
      const response = await app.request('/api/news/summarize/non-existent', {
        method: 'POST',
      });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(404);
      expect(data.error).toContain('not found');
    });
  });

  describe('GET /api/news/summary', () => {
    it('should return daily news summary', async () => {
      // Arrange
      const mockTopNews = [
        { id: '1', title: 'News 1', publishedAt: new Date() },
        { id: '2', title: 'News 2', publishedAt: new Date() },
      ];

      const mockImpactStats = [
        { direction: 'bullish', count: 5 },
        { direction: 'bearish', count: 2 },
        { direction: 'neutral', count: 3 },
      ];

      mockDb.limit
        .mockResolvedValueOnce(mockTopNews)
        .mockResolvedValueOnce(mockImpactStats)
        .mockResolvedValueOnce([
          { relatedCoins: ['BTC', 'ETH'] },
          { relatedCoins: ['BTC'] },
        ]);

      // Act
      const response = await app.request('/api/news/summary?period=daily');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.period).toBe('daily');
      expect(data.topNews).toBeDefined();
      expect(data.marketImpact).toBeDefined();
      expect(data.topCoins).toBeDefined();
    });

    it('should return weekly news summary', async () => {
      // Arrange
      mockDb.limit.mockResolvedValue([]);

      // Act
      const response = await app.request('/api/news/summary?period=weekly');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.period).toBe('weekly');
    });

    it('should return 400 for invalid period', async () => {
      // Act
      const response = await app.request('/api/news/summary?period=invalid');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toContain('Invalid period');
    });

    it('should aggregate top coins correctly', async () => {
      // Arrange
      const mockTopNews = [];
      const mockImpactStats = [];
      const mockAllNews = [
        { relatedCoins: ['BTC', 'ETH'] },
        { relatedCoins: ['BTC'] },
        { relatedCoins: ['BTC', 'ETH', 'SOL'] },
        { relatedCoins: ['SOL'] },
      ];

      mockDb.limit
        .mockResolvedValueOnce(mockTopNews)
        .mockResolvedValueOnce(mockImpactStats)
        .mockResolvedValueOnce(mockAllNews);

      // Act
      const response = await app.request('/api/news/summary?period=daily');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.topCoins).toBeDefined();
      expect(data.topCoins.length).toBeGreaterThan(0);

      // Verify BTC is most mentioned
      const btcEntry = data.topCoins.find((c: any) => c.coin === 'BTC');
      expect(btcEntry).toBeDefined();
      expect(btcEntry.count).toBe(3);
    });
  });

  describe('GET /api/news/status', () => {
    it('should return aggregation service status', async () => {
      // Act
      const response = await app.request('/api/news/status');
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.isRunning).toBeDefined();
    });
  });

  describe('POST /api/news/volume/start', () => {
    it('should start volume monitoring', async () => {
      // Act
      const response = await app.request('/api/news/volume/start', {
        method: 'POST',
      });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.message).toContain('started');
    });
  });

  describe('POST /api/news/volume/stop', () => {
    it('should stop volume monitoring', async () => {
      // Act
      const response = await app.request('/api/news/volume/stop', {
        method: 'POST',
      });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.message).toContain('stopped');
    });
  });
});
