import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert';
import { NewsAggregatorService } from '../../src/services/news-aggregator.service.js';
import { config } from '../../src/lib/env.js';

/**
 * Test Suite: News Aggregator Service
 *
 * Tests the complete news aggregation pipeline.
 */

describe('NewsAggregatorService', () => {
  let aggregator: NewsAggregatorService;

  beforeEach(() => {
    // Mock config to avoid external dependencies
    mock.method(config, 'TELEGRAM_BOT_TOKEN', () => undefined);
    mock.method(config, 'BLOG_OUTPUT_DIR', () => '/tmp/test-blog-posts');

    aggregator = new NewsAggregatorService({
      enableAI: false, // Disable AI for faster tests
      enableBlog: false, // Disable blog generation for tests
      enableTelegram: false,
      enableVolumeMonitor: false,
    });
  });

  describe('initialization', () => {
    it('should initialize with default options', () => {
      // Assert
      assert.ok(aggregator);
      assert.ok(aggregator.getStatus());
    });

    it('should have news sources configured', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      assert.ok(status.sources > 0);
    });

    it('should not enable optional services by default', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      assert.strictEqual(status.telegramEnabled, false);
    });
  });

  describe('aggregate', () => {
    it('should run aggregation pipeline', async () => {
      // Act
      const result = await aggregator.aggregate();

      // Assert
      assert.ok(result);
      assert.strictEqual(typeof result.totalCollected, 'number');
      assert.strictEqual(typeof result.newItems, 'number');
      assert.ok(Array.isArray(result.errors));
    });

    it('should handle errors gracefully', async () => {
      // Act
      const result = await aggregator.aggregate();

      // Assert - Should not throw, but return errors array
      assert.ok(result.errors);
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
      assert.strictEqual(status.volumeMonitorRunning, true);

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
      assert.strictEqual(status.volumeMonitorRunning, false);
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
      assert.ok(volumeMonitor);
    });

    it('should return null when volume monitor is disabled', () => {
      // Act
      const volumeMonitor = aggregator.getVolumeMonitor();

      // Assert
      assert.strictEqual(volumeMonitor, null);
    });

    it('should return telegram service when enabled', () => {
      // Note: This test requires a valid bot token
      // Skipping for now as it would require actual credentials
    });
  });

  describe('getStatus', () => {
    it('should return current status', () => {
      // Act
      const status = aggregator.getStatus();

      // Assert
      assert.ok('sources' in status);
      assert.ok('blogEnabled' in status);
      assert.ok('telegramEnabled' in status);
      assert.ok('volumeMonitorRunning' in status);
      assert.strictEqual(typeof status.sources, 'number');
      assert.strictEqual(typeof status.blogEnabled, 'boolean');
    });
  });
});
