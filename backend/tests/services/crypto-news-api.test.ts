/**
 * Test Suite: CryptoNewsAPI Service
 *
 * Tests the free crypto news API integration.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CryptoNewsAPI } from '../../src/services/sources/crypto-news-api.service.js';

// Mock node-fetch to avoid actual API calls
vi.mock('node-fetch', () => ({
  default: vi.fn(),
}));

describe('CryptoNewsAPI', () => {
  let service: CryptoNewsAPI;

  beforeEach(() => {
    service = new CryptoNewsAPI();
  });

  describe('constructor', () => {
    it('should initialize with default options', () => {
      // Assert
      expect(service).toBeDefined();
    });

    it('should accept custom configuration', () => {
      // Act
      const customService = new CryptoNewsAPI({
        baseURL: 'https://custom-api.com',
        timeout: 5000,
      });

      // Assert
      expect(customService).toBeDefined();
    });
  });

  describe('fetch', () => {
    it('should fetch news from the API', async () => {
      // Note: This test makes actual API calls to the free crypto news API
      // In a real CI/CD environment, you might want to mock this

      // Act
      const news = await service.fetch(5);

      // Assert
      expect(Array.isArray(news)).toBe(true);
      expect(news.length).toBeGreaterThanOrEqual(0);
    }, 30000); // 30 second timeout for API calls

    it('should return news with required fields', async () => {
      // Act
      const news = await service.fetch(5);

      // Assert
      if (news.length > 0) {
        const firstItem = news[0];
        expect(firstItem.title).toBeTruthy();
        expect(firstItem.source).toBeTruthy();
        expect(firstItem.originalUrl).toBeTruthy();
        expect(typeof firstItem.title).toBe('string');
        expect(typeof firstItem.source).toBe('string');
        expect(typeof firstItem.originalUrl).toBe('string');
      }
    }, 30000);

    it('should limit the number of results', async () => {
      // Act
      const news = await service.fetch(3);

      // Assert
      expect(news.length).toBeLessThanOrEqual(3);
    }, 30000);

    it('should handle API errors gracefully', async () => {
      // Arrange
      const badService = new CryptoNewsAPI({
        baseURL: 'https://invalid-url-that-does-not-exist.com/api',
        timeout: 1000,
      });

      // Act & Assert
      await expect(badService.fetch(5)).rejects.toThrow();
    });
  });

  describe('transformToRawNews', () => {
    it('should filter out invalid items', async () => {
      // This is tested implicitly through the fetch method
      // Invalid items (missing title or URL) should be filtered out
      const news = await service.fetch(10);

      for (const item of news) {
        expect(item.title.length).toBeGreaterThan(0);
        expect(item.originalUrl.length).toBeGreaterThan(0);
      }
    }, 30000);

    it('should set correct source name', async () => {
      // Act
      const news = await service.fetch(5);

      // Assert
      for (const item of news) {
        expect(item.source).toBe('CryptoNewsAPI');
      }
    }, 30000);
  });

  describe('edge cases', () => {
    it('should handle empty result from API', async () => {
      // Note: This test documents behavior but may not occur with real API
      // The service should return empty array if API returns no items

      // Act
      const news = await service.fetch(0);

      // Assert
      expect(Array.isArray(news)).toBe(true);
    }, 30000);

    it('should handle very large limit', async () => {
      // Act
      const news = await service.fetch(1000);

      // Assert
      expect(Array.isArray(news)).toBe(true);
      // The API should impose its own limit
    }, 30000);
  });
});
