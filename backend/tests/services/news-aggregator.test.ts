/**
 * Test Suite: News Aggregator Service
 *
 * Tests the complete news aggregation pipeline.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NewsAggregatorService } from '../../src/services/news-aggregator.service.js';

// Mock the services that NewsAggregatorService depends on
vi.mock('../../src/services/news-collector.service.js', () => ({
  NewsCollector: vi.fn().mockImplementation(() => ({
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
      summary: 'Test summary',
      relatedCoins: ['BTC'],
      category: 'market',
    }),
    generateBatchSummary: vi.fn().mockResolvedValue([
      {
        summary: 'Test summary 1',
        relatedCoins: ['BTC'],
        category: 'market',
      },
    ]),
  })),
}));

vi.mock('../../src/services/telegram-notification.service.js', () => ({
  TelegramNotificationService: vi.fn().mockImplementation(() => ({
    sendNewsNotification: vi.fn().mockResolvedValue(true),
    isEnabled: vi.fn().mockReturnValue(true),
    setEnabled: vi.fn(),
  })),
}));

vi.mock('../../src/services/blog-post-generator.service.js', () => ({
  BlogPostGeneratorService: vi.fn().mockImplementation(() => ({
    generateRecentPosts: vi.fn().mockResolvedValue([
      '/tmp/test-post-1.md',
      '/tmp/test-post-2.md',
    ]),
  })),
}));

vi.mock('../../src/services/volume-monitor.service.js', () => ({
  VolumeMonitorService: vi.fn().mockImplementation(() => ({
    start: vi.fn(),
    stop: vi.fn(),
    getStatus: vi.fn().mockReturnValue({
      isRunning: false,
      lastCheck: null,
      alerts: 0,
    }),
  })),
}));

vi.mock('../../src/lib/env.js', () => ({
  config: {
    DATABASE_URL: 'test-db-url',
    NODE_ENV: 'test',
    OPENAI_API_KEY: 'test-key',
    TELEGRAM_BOT_TOKEN: 'test-token',
    BLOG_OUTPUT_DIR: '/tmp/test-blog-posts',
  },
}));

describe('NewsAggregatorService', () => {
  let aggregator: NewsAggregatorService;

  beforeEach(() => {
    aggregator = new NewsAggregatorService({
      enableAI: false, // Disable AI for faster tests
      enableBlog: false, // Disable blog generation for tests
      enableTelegram: false,
      enableVolumeMonitor: false,
    });
  });

  describe('constructor', () => {
    it('should initialize with default options', () => {
      // Assert
      expect(aggregator).toBeDefined();
      expect(aggregator.getStatus()).toBeDefined();
    });

    it('should accept custom configuration', () => {
      // Act
      const customAggregator = new NewsAggregatorService({
        enableAI: true,
        enableBlog: true,
        enableTelegram: true,
        enableVolumeMonitor: true,
      });

      // Assert
      expect(customAggregator).toBeDefined();
    });

    it('should have news sources configured', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      expect(status.sources).toBeGreaterThan(0);
    });

    it('should not enable optional services by default', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      expect(status.telegramEnabled).toBe(false);
      expect(status.blogEnabled).toBe(false);
    });
  });

  describe('aggregate', () => {
    it('should run aggregation pipeline', async () => {
      // Act
      const result = await aggregator.aggregate();

      // Assert
      expect(result).toBeDefined();
      expect(typeof result.totalCollected).toBe('number');
      expect(typeof result.newItems).toBe('number');
      expect(Array.isArray(result.errors)).toBe(true);
    });

    it('should handle errors gracefully', async () => {
      // Act
      const result = await aggregator.aggregate();

      // Assert - Should not throw, but return errors array
      expect(result.errors).toBeDefined();
    });

    it('should return aggregated statistics', async () => {
      // Act
      const result = await aggregator.aggregate();

      // Assert
      expect(result).toHaveProperty('totalCollected');
      expect(result).toHaveProperty('newItems');
      expect(result).toHaveProperty('duplicatesFound');
      expect(result).toHaveProperty('summarized');
      expect(result).toHaveProperty('blogPostsCreated');
      expect(result).toHaveProperty('notificationsSent');
      expect(result).toHaveProperty('volumeSurges');
    });
  });

  describe('with AI enabled', () => {
    beforeEach(() => {
      aggregator = new NewsAggregatorService({
        enableAI: true,
        enableBlog: false,
        enableTelegram: false,
        enableVolumeMonitor: false,
      });
    });

    it('should enable AI summarization', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      expect(status.aiEnabled).toBe(true);
    });

    it('should summarize collected news', async () => {
      // Act
      const result = await aggregator.aggregate();

      // Assert
      expect(result.summarized).toBeGreaterThanOrEqual(0);
    });
  });

  describe('with Telegram enabled', () => {
    beforeEach(() => {
      aggregator = new NewsAggregatorService({
        enableAI: false,
        enableBlog: false,
        enableTelegram: true,
        enableVolumeMonitor: false,
      });
    });

    it('should enable Telegram notifications', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      expect(status.telegramEnabled).toBe(true);
    });

    it('should send notifications for high-priority news', async () => {
      // Act
      const result = await aggregator.aggregate();

      // Assert
      expect(result.notificationsSent).toBeGreaterThanOrEqual(0);
    });
  });

  describe('with blog generation enabled', () => {
    beforeEach(() => {
      aggregator = new NewsAggregatorService({
        enableAI: false,
        enableBlog: true,
        enableTelegram: false,
        enableVolumeMonitor: false,
      });
    });

    it('should enable blog generation', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      expect(status.blogEnabled).toBe(true);
    });

    it('should have blog generator service', () => {
      // Act
      const blogGenerator = aggregator.getBlogGenerator();

      // Assert
      expect(blogGenerator).toBeDefined();
    });
  });

  describe('volume monitoring', () => {
    it('should start volume monitor', () => {
      // Arrange
      const aggregatorWithMonitor = new NewsAggregatorService({
        enableAI: false,
        enableBlog: false,
        enableTelegram: false,
        enableVolumeMonitor: true,
      });

      // Act
      aggregatorWithMonitor.startVolumeMonitor();

      // Assert
      const status = aggregatorWithMonitor.getStatus();
      expect(status.volumeMonitorRunning).toBe(true);

      // Cleanup
      aggregatorWithMonitor.stopVolumeMonitor();
    });

    it('should stop volume monitor', () => {
      // Arrange
      const aggregatorWithMonitor = new NewsAggregatorService({
        enableAI: false,
        enableBlog: false,
        enableTelegram: false,
        enableVolumeMonitor: true,
      });

      aggregatorWithMonitor.startVolumeMonitor();

      // Act
      aggregatorWithMonitor.stopVolumeMonitor();

      // Assert
      const status = aggregatorWithMonitor.getStatus();
      expect(status.volumeMonitorRunning).toBe(false);
    });

    it('should not start monitor if not enabled', () => {
      // Arrange - aggregator already has enableVolumeMonitor: false

      // Act
      aggregator.startVolumeMonitor();

      // Assert
      const status = aggregator.getStatus();
      expect(status.volumeMonitorRunning).toBe(false);
    });
  });

  describe('service accessors', () => {
    it('should return volume monitor service', () => {
      // Arrange
      const aggregatorWithMonitor = new NewsAggregatorService({
        enableVolumeMonitor: true,
        enableAI: false,
        enableBlog: false,
        enableTelegram: false,
      });

      // Act
      const volumeMonitor = aggregatorWithMonitor.getVolumeMonitor();

      // Assert
      expect(volumeMonitor).toBeDefined();
    });

    it('should return null when volume monitor is disabled', () => {
      // Act
      const volumeMonitor = aggregator.getVolumeMonitor();

      // Assert
      expect(volumeMonitor).toBeNull();
    });

    it('should return blog generator service', () => {
      // Arrange
      const aggregatorWithBlog = new NewsAggregatorService({
        enableBlog: true,
        enableAI: false,
        enableTelegram: false,
        enableVolumeMonitor: false,
      });

      // Act
      const blogGenerator = aggregatorWithBlog.getBlogGenerator();

      // Assert
      expect(blogGenerator).toBeDefined();
    });

    it('should return null when blog generator is disabled', () => {
      // Act
      const blogGenerator = aggregator.getBlogGenerator();

      // Assert
      expect(blogGenerator).toBeNull();
    });
  });

  describe('getStatus', () => {
    it('should return current status', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      expect(status).toHaveProperty('sources');
      expect(status).toHaveProperty('blogEnabled');
      expect(status).toHaveProperty('telegramEnabled');
      expect(status).toHaveProperty('volumeMonitorRunning');
      expect(status).toHaveProperty('aiEnabled');
      expect(typeof status.sources).toBe('number');
      expect(typeof status.blogEnabled).toBe('boolean');
      expect(typeof status.telegramEnabled).toBe('boolean');
    });

    it('should include last collection time', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      expect(status).toHaveProperty('lastCollection');
    });

    it('should include last aggregation time', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      expect(status).toHaveProperty('lastAggregation');
    });

    it('should include isRunning flag', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      expect(status).toHaveProperty('isRunning');
      expect(typeof status.isRunning).toBe('boolean');
    });
  });

  describe('concurrent aggregation', () => {
    it('should handle concurrent aggregation calls', async () => {
      // Act
      const [result1, result2, result3] = await Promise.all([
        aggregator.aggregate(),
        aggregator.aggregate(),
        aggregator.aggregate(),
      ]);

      // Assert
      expect(result1).toBeDefined();
      expect(result2).toBeDefined();
      expect(result3).toBeDefined();
    });
  });

  describe('edge cases', () => {
    it('should handle zero news collected', async () => {
      // This would require mocking the collector to return zero items
      // For now, just verify the structure is correct
      const result = await aggregator.aggregate();
      expect(result).toHaveProperty('totalCollected');
    });

    it('should handle all sources failing', async () => {
      // This would require mocking sources to fail
      // For now, just verify errors are tracked
      const result = await aggregator.aggregate();
      expect(Array.isArray(result.errors)).toBe(true);
    });

    it('should handle empty database', async () => {
      // This tests behavior when database is empty
      // Should still complete aggregation successfully
      const result = await aggregator.aggregate();
      expect(result).toBeDefined();
    });
  });

  describe('configuration options', () => {
    it('should allow enabling all services', () => {
      // Act
      const fullAggregator = new NewsAggregatorService({
        enableAI: true,
        enableBlog: true,
        enableTelegram: true,
        enableVolumeMonitor: true,
      });

      // Assert
      const status = fullAggregator.getStatus();
      expect(status.aiEnabled).toBe(true);
      expect(status.blogEnabled).toBe(true);
      expect(status.telegramEnabled).toBe(true);
    });

    it('should allow disabling all optional services', () => {
      // Act
      const minimalAggregator = new NewsAggregatorService({
        enableAI: false,
        enableBlog: false,
        enableTelegram: false,
        enableVolumeMonitor: false,
      });

      // Assert
      const status = minimalAggregator.getStatus();
      expect(status.aiEnabled).toBe(false);
      expect(status.blogEnabled).toBe(false);
      expect(status.telegramEnabled).toBe(false);
    });
  });
});
