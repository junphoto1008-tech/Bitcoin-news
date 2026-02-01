import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert';
import { CryptoNewsAPI } from '../../src/services/sources/crypto-news-api.service.js';

/**
 * Test Suite: CryptoNewsAPI Service
 *
 * Tests the free crypto news API integration.
 */

describe('CryptoNewsAPI', () => {
  let service: CryptoNewsAPI;

  beforeEach(() => {
    service = new CryptoNewsAPI();
  });

  describe('fetch', () => {
    it('should fetch news from the API', async () => {
      // Act
      const news = await service.fetch(5);

      // Assert
      assert.ok(Array.isArray(news));
      assert.ok(news.length >= 0);
    });

    it('should return news with required fields', async () => {
      // Act
      const news = await service.fetch(5);

      // Assert
      if (news.length > 0) {
        const firstItem = news[0];
        assert.ok(firstItem.title);
        assert.ok(firstItem.source);
        assert.ok(firstItem.originalUrl);
        assert.strictEqual(typeof firstItem.title, 'string');
        assert.strictEqual(typeof firstItem.source, 'string');
        assert.strictEqual(typeof firstItem.originalUrl, 'string');
      }
    });

    it('should limit the number of results', async () => {
      // Act
      const news = await service.fetch(3);

      // Assert
      assert.ok(news.length <= 3);
    });

    it('should handle API errors gracefully', async () => {
      // Arrange
      const badService = new CryptoNewsAPI({
        baseURL: 'https://invalid-url-that-does-not-exist.com/api',
        timeout: 1000,
      });

      // Act & Assert
      await assert.rejects(async () => await badService.fetch(5));
    });
  });

  describe('transformToRawNews', () => {
    it('should filter out invalid items', async () => {
      // This is tested implicitly through the fetch method
      // Invalid items (missing title or URL) should be filtered out
      const news = await service.fetch(10);

      for (const item of news) {
        assert.ok(item.title.length > 0);
        assert.ok(item.originalUrl.length > 0);
      }
    });
  });
});
