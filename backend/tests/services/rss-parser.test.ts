import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { RSSNewsParser, DEFAULT_RSS_FEEDS } from '../../src/services/sources/rss-parser.service.js';

/**
 * Test Suite: RSS Parser Service
 *
 * Tests the RSS feed parsing functionality.
 */

describe('RSSNewsParser', () => {
  let parser: RSSNewsParser;

  beforeEach(() => {
    parser = new RSSNewsParser({
      feeds: [
        {
          name: 'TestFeed',
          url: 'https://cointelegraph.com/rss',
          enabled: true,
        },
      ],
      maxItems: 10,
    });
  });

  describe('fetch', () => {
    it('should fetch news from RSS feeds', async () => {
      // Act
      const news = await parser.fetch();

      // Assert
      assert.ok(Array.isArray(news));
    });

    it('should return news with required fields', async () => {
      // Act
      const news = await parser.fetch();

      // Assert
      if (news.length > 0) {
        const firstItem = news[0];
        assert.ok(firstItem.title);
        assert.ok(firstItem.source);
        assert.ok(firstItem.originalUrl);
        assert.ok(firstItem.source.includes('RSS-'));
      }
    });

    it('should limit the number of results', async () => {
      // Act
      const news = await parser.fetch();

      // Assert
      assert.ok(news.length <= 10);
    });

    it('should sort by publication date', async () => {
      // Act
      const news = await parser.fetch();

      // Assert - Items should be sorted newest first
      if (news.length >= 2) {
        for (let i = 0; i < news.length - 1; i++) {
          const current = news[i].publishedAt?.getTime() || 0;
          const next = news[i + 1].publishedAt?.getTime() || 0;
          assert.ok(current >= next);
        }
      }
    });
  });

  describe('feed management', () => {
    it('should add a new feed', () => {
      // Act
      parser.addFeed({
        name: 'NewFeed',
        url: 'https://example.com/feed',
        enabled: true,
      });

      // Assert
      const feeds = parser.getFeeds();
      assert.ok(feeds.some((f) => f.name === 'NewFeed'));
    });

    it('should remove a feed by name', () => {
      // Arrange
      const feedName = 'TestFeed';

      // Act
      const result = parser.removeFeed(feedName);

      // Assert
      assert.strictEqual(result, true);
      const feeds = parser.getFeeds();
      assert.ok(!feeds.some((f) => f.name === feedName));
    });

    it('should return false when removing non-existent feed', () => {
      // Act
      const result = parser.removeFeed('NonExistentFeed');

      // Assert
      assert.strictEqual(result, false);
    });

    it('should get list of configured feeds', () => {
      // Act
      const feeds = parser.getFeeds();

      // Assert
      assert.ok(Array.isArray(feeds));
      assert.ok(feeds.length > 0);
    });
  });

  describe('HTML stripping', () => {
    it('should strip HTML tags from content', async () => {
      // This is tested implicitly through the fetch method
      // Content should not contain raw HTML tags
      const news = await parser.fetch();

      for (const item of news) {
        if (item.content) {
          // Check that content doesn't have script or style tags
          assert.ok(!item.content.includes('<script'));
          assert.ok(!item.content.includes('<style'));
        }
      }
    });
  });
});
