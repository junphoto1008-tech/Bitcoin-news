import { describe, it, expect, beforeEach, mock } from 'bun:test';
import { AISummaryService } from '../../src/services/ai-summary.service';
import { config } from '../../src/lib/env';
import type { SummaryResult } from '../../src/types/news';

/**
 * Test Suite: AISummaryService
 *
 * Tests the AI-powered news summarization functionality including:
 * - Korean summary generation
 * - Coin symbol extraction
 * - Category classification
 * - Error handling for API failures
 */

// Mock OpenAI client
class MockOpenAI {
  async create() {
    return {
      choices: [{
        message: {
          content: `비트코인이 새로운 최고가를 기록했습니다. 기관 투자자들의 매수 수요가 증가하고 있으며, ETF 승인 기대감도 높아지고 있습니다.

관련코인: BTC, ETH
카테고리: 시장동향`
        }
      }]
    };
  }
}

describe('AISummaryService', () => {
  let service: AISummaryService;

  beforeEach(() => {
    // Mock environment variables
    process.env.OPENAI_API_KEY = 'test-key';
    service = new AISummaryService();
  });

  describe('generateSummary', () => {
    it('should generate Korean summary from English news', async () => {
      // Arrange
      const newsItem = {
        title: 'Bitcoin Reaches New All-Time High',
        content: 'Bitcoin has surged to a new all-time high of $100,000, driven by institutional demand and ETF approval hopes.',
      };

      // Act
      const result = await service.generateSummary(newsItem.title, newsItem.content);

      // Assert
      expect(result.summary).toBeTruthy();
      expect(result.summary.length).toBeGreaterThan(0);
      // Korean text should contain Korean characters
      expect(/[가-힣]/.test(result.summary)).toBe(true);
    });

    it('should extract related coin symbols', async () => {
      // Arrange
      const newsItem = {
        title: 'BTC and ETH Surge as Market Rally Continues',
        content: 'Both Bitcoin and Ethereum showed strong gains today.',
      };

      // Act
      const result = await service.generateSummary(newsItem.title, newsItem.content);

      // Assert
      expect(result.relatedCoins).toContain('BTC');
      expect(result.relatedCoins).toContain('ETH');
    });

    it('should classify news category', async () => {
      // Arrange
      const newsItem = {
        title: 'SEC Approves Bitcoin ETF Applications',
        content: 'The Securities and Exchange Commission has approved multiple spot Bitcoin ETF applications.',
      };

      // Act
      const result = await service.generateSummary(newsItem.title, newsItem.content);

      // Assert
      expect(result.category).toBeTruthy();
      expect(['market', 'regulation', 'exchange', 'defi', 'nft', 'technology', 'security'])
        .toContain(result.category);
    });

    it('should handle long content by truncating', async () => {
      // Arrange
      const longContent = 'News article. '.repeat(1000); // Very long content
      const newsItem = {
        title: 'Test News',
        content: longContent,
      };

      // Act & Assert - Should not throw error
      const result = await service.generateSummary(newsItem.title, newsItem.content);
      expect(result.summary).toBeTruthy();
    });

    it('should handle API errors gracefully', async () => {
      // Arrange - Create service with invalid API key
      const errorService = new AISummaryService({ apiKey: 'invalid-key' });

      // Act & Assert
      const result = await errorService.generateSummary('Test', 'Content');

      // Should return fallback result
      expect(result.summary).toBeTruthy();
      expect(result.summary).toContain('요약을 생성할 수 없습니다');
    });
  });

  describe('parseSummaryResponse', () => {
    it('should parse correctly formatted response', () => {
      // Arrange
      const response = `비트코인이 상승했습니다.

관련코인: BTC, ETH, SOL
카테고리: 시장동향`;

      // Act
      const result = service.parseSummaryResponse(response);

      // Assert
      expect(result.summary).toContain('비트코인');
      expect(result.relatedCoins).toEqual(['BTC', 'ETH', 'SOL']);
      expect(result.category).toBe('market');
    });

    it('should handle missing coin symbols', () => {
      // Arrange
      const response = `뉴스 요약 내용입니다.`;

      // Act
      const result = service.parseSummaryResponse(response);

      // Assert
      expect(result.summary).toContain('뉴스 요약');
      expect(result.relatedCoins).toEqual([]);
      expect(result.category).toBe('market'); // Default category
    });

    it('should map Korean categories to English', () => {
      // Arrange
      const testCases = [
        { input: '카테고리: 시장동향', expected: 'market' },
        { input: '카테고리: 규제', expected: 'regulation' },
        { input: '카테고리: 거래소', expected: 'exchange' },
        { input: '카테고리: DeFi', expected: 'defi' },
        { input: '카테고리: NFT', expected: 'nft' },
        { input: '카테고리: 기술', expected: 'technology' },
        { input: '카테고리: 보안', expected: 'security' },
      ];

      for (const testCase of testCases) {
        // Act
        const result = service.parseSummaryResponse(`요약\n${testCase.input}`);

        // Assert
        expect(result.category).toBe(testCase.expected);
      }
    });
  });
});
