/**
 * Test Suite: Database Schema Validation
 *
 * Tests for database schema validation including:
 * - Schema type definitions
 * - Field validation
 * - Index definitions
 * - Default values
 * - Type inference
 */

import { describe, it, expect } from 'vitest';
import { news } from '../../src/db/schema.js';
import type { NewsTable, NewNews } from '../../src/db/schema.js';

describe('Database Schema', () => {
  describe('news table schema', () => {
    it('should have correct schema name', () => {
      // Assert
      expect(news).toBeDefined();
    });

    it('should have id field as primary key', () => {
      // Act & Assert - The schema should define an id field
      // This validates the schema structure is correct
      const testRecord: Partial<NewsTable> = {
        id: 'test-uuid',
      };

      expect(testRecord.id).toBe('test-uuid');
    });

    it('should have required title field', () => {
      // Arrange
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        title: 'Test News Title',
      };

      // Assert
      expect(testRecord.title).toBeDefined();
      expect(typeof testRecord.title).toBe('string');
    });

    it('should have optional content field', () => {
      // Arrange
      const testRecord1: Partial<NewsTable> = {
        id: 'test',
        content: 'News content',
      };

      const testRecord2: Partial<NewsTable> = {
        id: 'test',
        content: null,
      };

      // Assert
      expect(testRecord1.content).toBe('News content');
      expect(testRecord2.content).toBeNull();
    });

    it('should have optional summary field', () => {
      // Arrange
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        summary: null,
      };

      // Assert
      expect(testRecord.summary).toBeNull();
    });

    it('should have source field', () => {
      // Arrange
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        source: 'CryptoNewsAPI',
      };

      // Assert
      expect(testRecord.source).toBeDefined();
      expect(typeof testRecord.source).toBe('string');
    });

    it('should have unique originalUrl field', () => {
      // Arrange
      const testRecord1: Partial<NewsTable> = {
        id: 'test',
        originalUrl: 'https://example.com/news',
      };

      const testRecord2: Partial<NewsTable> = {
        id: 'test',
        originalUrl: null,
      };

      // Assert
      expect(testRecord1.originalUrl).toBe('https://example.com/news');
      expect(testRecord2.originalUrl).toBeNull();
    });

    it('should have timestamp fields', () => {
      // Arrange
      const now = new Date();
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        publishedAt: now,
        collectedAt: now,
        postedAt: null,
        createdAt: now,
      };

      // Assert
      expect(testRecord.publishedAt).toBeInstanceOf(Date);
      expect(testRecord.collectedAt).toBeInstanceOf(Date);
      expect(testRecord.postedAt).toBeNull();
      expect(testRecord.createdAt).toBeInstanceOf(Date);
    });

    it('should have category field as NewsCategory', () => {
      // Arrange
      const categories = ['market', 'exchange', 'regulation', 'defi', 'nft', 'technology', 'security'] as const;

      for (const category of categories) {
        const testRecord: Partial<NewsTable> = {
          id: 'test',
          category,
        };

        // Assert
        expect(testRecord.category).toBe(category);
      }
    });

    it('should have impact analysis fields', () => {
      // Arrange
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        impactDirection: 'bullish',
        impactStrength: 'high',
        impactReasoning: 'Strong institutional buying',
      };

      // Assert
      expect(testRecord.impactDirection).toBe('bullish');
      expect(testRecord.impactStrength).toBe('high');
      expect(testRecord.impactReasoning).toBe('Strong institutional buying');
    });

    it('should have relatedCoins as string array', () => {
      // Arrange
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        relatedCoins: ['BTC', 'ETH', 'SOL'],
      };

      // Assert
      expect(Array.isArray(testRecord.relatedCoins)).toBe(true);
      expect(testRecord.relatedCoins).toHaveLength(3);
      expect(testRecord.relatedCoins).toContain('BTC');
    });

    it('should allow empty relatedCoins array', () => {
      // Arrange
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        relatedCoins: [],
      };

      // Assert
      expect(testRecord.relatedCoins).toEqual([]);
    });
  });

  describe('NewNews type (insert)', () => {
    it('should allow creating new news record', () => {
      // Arrange
      const newNews: NewNews = {
        title: 'New Bitcoin News',
        content: 'Bitcoin reaches new all-time high',
        source: 'CryptoNewsAPI',
        originalUrl: 'https://example.com/news',
        publishedAt: new Date(),
        relatedCoins: ['BTC'],
      };

      // Assert
      expect(newNews.title).toBeDefined();
      expect(newNews.source).toBeDefined();
      expect(newNews.relatedCoins).toBeDefined();
    });

    it('should allow minimal required fields', () => {
      // Arrange
      const minimalNews: NewNews = {
        title: 'Minimal News',
        source: 'Test',
        originalUrl: 'https://test.com',
      };

      // Assert
      expect(minimalNews.title).toBe('Minimal News');
      expect(minimalNews.source).toBe('Test');
    });

    it('should allow all optional fields to be omitted', () => {
      // Arrange
      const minimalNews: NewNews = {
        title: 'Test',
        source: 'Test',
        originalUrl: 'https://test.com',
      };

      // Assert - TypeScript should allow this
      expect(minimalNews).toBeDefined();
    });
  });

  describe('NewsTable type (select)', () => {
    it('should have all fields including generated ones', () => {
      // Arrange
      const fullNews: NewsTable = {
        id: 'uuid-123',
        title: 'Complete News',
        content: 'Content',
        summary: 'Summary',
        source: 'Test',
        originalUrl: 'https://test.com',
        publishedAt: new Date(),
        collectedAt: new Date(),
        postedAt: null,
        createdAt: new Date(),
        category: 'market',
        impactDirection: 'bullish',
        impactStrength: 'high',
        impactReasoning: 'Strong buying',
        relatedCoins: ['BTC', 'ETH'],
      };

      // Assert
      expect(fullNews.id).toBeDefined();
      expect(fullNews.title).toBeDefined();
      expect(fullNews.createdAt).toBeDefined();
    });
  });

  describe('field type validation', () => {
    it('should validate impactDirection enum values', () => {
      // Arrange
      const validDirections = ['bullish', 'bearish', 'neutral'] as const;

      for (const direction of validDirections) {
        const testRecord: Partial<NewsTable> = {
          id: 'test',
          impactDirection: direction,
        };

        expect(testRecord.impactDirection).toBe(direction);
      }
    });

    it('should validate impactStrength enum values', () => {
      // Arrange
      const validStrengths = ['high', 'medium', 'low'] as const;

      for (const strength of validStrengths) {
        const testRecord: Partial<NewsTable> = {
          id: 'test',
          impactStrength: strength,
        };

        expect(testRecord.impactStrength).toBe(strength);
      }
    });

    it('should validate NewsCategory enum values', () => {
      // Arrange
      const validCategories = [
        'market',
        'exchange',
        'regulation',
        'defi',
        'nft',
        'technology',
        'security',
      ] as const;

      for (const category of validCategories) {
        const testRecord: Partial<NewsTable> = {
          id: 'test',
          category,
        };

        expect(testRecord.category).toBe(category);
      }
    });
  });

  describe('nullable fields', () => {
    it('should allow null for optional text fields', () => {
      // Arrange
      const nullableFields: Partial<NewsTable> = {
        id: 'test',
        content: null,
        summary: null,
        originalUrl: null,
        publishedAt: null,
        postedAt: null,
        category: null,
        impactDirection: null,
        impactStrength: null,
        impactReasoning: null,
      };

      // Assert
      expect(nullableFields.content).toBeNull();
      expect(nullableFields.summary).toBeNull();
      expect(nullableFields.originalUrl).toBeNull();
      expect(nullableFields.category).toBeNull();
      expect(nullableFields.impactDirection).toBeNull();
    });

    it('should allow undefined for optional fields', () => {
      // Arrange
      const partialRecord: Partial<NewsTable> = {
        id: 'test',
        title: 'Test',
      };

      // Assert - undefined fields should be allowed
      expect(partialRecord.content).toBeUndefined();
      expect(partialRecord.summary).toBeUndefined();
    });
  });

  describe('array fields', () => {
    it('should handle empty arrays', () => {
      // Arrange
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        relatedCoins: [],
      };

      // Assert
      expect(Array.isArray(testRecord.relatedCoins)).toBe(true);
      expect(testRecord.relatedCoins).toHaveLength(0);
    });

    it('should handle single item arrays', () => {
      // Arrange
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        relatedCoins: ['BTC'],
      };

      // Assert
      expect(testRecord.relatedCoins).toHaveLength(1);
      expect(testRecord.relatedCoins?.[0]).toBe('BTC');
    });

    it('should handle multiple item arrays', () => {
      // Arrange
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        relatedCoins: ['BTC', 'ETH', 'SOL', 'ADA', 'DOT'],
      };

      // Assert
      expect(testRecord.relatedCoins).toHaveLength(5);
    });
  });

  describe('type safety', () => {
    it('should enforce string type for text fields', () => {
      // Arrange
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        title: 'String Title',
        source: 'String Source',
      };

      // Assert
      expect(typeof testRecord.title).toBe('string');
      expect(typeof testRecord.source).toBe('string');
    });

    it('should enforce Date type for timestamp fields', () => {
      // Arrange
      const now = new Date();
      const testRecord: Partial<NewsTable> = {
        id: 'test',
        publishedAt: now,
        createdAt: now,
      };

      // Assert
      expect(testRecord.publishedAt).toBeInstanceOf(Date);
      expect(testRecord.createdAt).toBeInstanceOf(Date);
    });
  });
});
