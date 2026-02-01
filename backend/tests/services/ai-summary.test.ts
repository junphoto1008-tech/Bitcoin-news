/**
 * Test Suite: AISummaryService
 *
 * Tests the AI-powered news summarization functionality including:
 * - Korean summary generation
 * - Coin symbol extraction
 * - Category classification
 * - Error handling for API failures
 * - Batch summary generation
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { AISummaryService } from '../../src/services/ai-summary.service.js';
import type { SummaryResult } from '../../src/types/news.js';

// Mock OpenAI module
vi.mock('openai', () => ({
  default: vi.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: vi.fn(),
      },
    },
  })),
}));

describe('AISummaryService', () => {
  let service: AISummaryService;
  let mockOpenAI: any;

  beforeEach(() => {
    // Set required environment variable
    process.env.OPENAI_API_KEY = 'test-api-key';

    // Import mocked OpenAI
    const OpenAI = await import('openai');
    mockOpenAI = new OpenAI.default();

    // Create service instance
    service = new AISummaryService({
      apiKey: 'test-api-key',
      model: 'gpt-4o-mini',
      maxTokens: 500,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with default options', () => {
      // Act
      const testService = new AISummaryService({ apiKey: 'test-key' });

      // Assert
      expect(testService).toBeDefined();
    });

    it('should throw error when API key is not provided', () => {
      // Arrange
      delete process.env.OPENAI_API_KEY;

      // Act & Assert
      expect(() => new AISummaryService({ apiKey: '' })).toThrow('OPENAI_API_KEY is required');
    });
  });

  describe('generateSummary', () => {
    it('should generate Korean summary from English news', async () => {
      // Arrange
      const mockResponse = {
        choices: [{
          message: {
            content: `비트코인이 새로운 최고가를 기록했습니다. 기관 투자자들의 매수 수요가 증가하고 있으며, ETF 승인 기대감도 높아지고 있습니다.

관련코인: BTC, ETH
카테고리: 시장동향`
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const newsItem = {
        title: 'Bitcoin Reaches New All-Time High',
        content: 'Bitcoin has surged to a new all-time high of $100,000.',
      };

      // Act
      const result = await service.generateSummary(newsItem.title, newsItem.content);

      // Assert
      expect(result.summary).toBeTruthy();
      expect(result.summary.length).toBeGreaterThan(0);
      expect(/[가-힣]/.test(result.summary)).toBe(true);
    });

    it('should extract related coin symbols from response', async () => {
      // Arrange
      const mockResponse = {
        choices: [{
          message: {
            content: `비트코인과 이더리움이 상승했습니다.

관련코인: BTC, ETH, SOL
카테고리: 시장동향`
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      // Act
      const result = await service.generateSummary(
        'BTC and ETH Surge as Market Rally Continues',
        'Both Bitcoin and Ethereum showed strong gains today.'
      );

      // Assert
      expect(result.relatedCoins).toContain('BTC');
      expect(result.relatedCoins).toContain('ETH');
      expect(result.relatedCoins).toContain('SOL');
    });

    it('should classify news category correctly', async () => {
      // Arrange
      const mockResponse = {
        choices: [{
          message: {
            content: `SEC가 비트코인 ETF를 승인했습니다.

관련코인: BTC
카테고리: 규제`
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      // Act
      const result = await service.generateSummary(
        'SEC Approves Bitcoin ETF Applications',
        'The SEC has approved multiple spot Bitcoin ETF applications.'
      );

      // Assert
      expect(result.category).toBe('regulation');
    });

    it('should handle long content by truncating', async () => {
      // Arrange
      const longContent = 'News article content. '.repeat(1000);
      const mockResponse = {
        choices: [{
          message: {
            content: `요약본입니다.

관련코인: BTC
카테고리: 시장동향`
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      // Act
      const result = await service.generateSummary('Test News', longContent);

      // Assert
      expect(result.summary).toBeTruthy();
      expect(mockOpenAI.chat.completions.create).toHaveBeenCalled();
      const callArgs = mockOpenAI.chat.completions.create.mock.calls[0][0];
      const promptLength = callArgs.messages[1].content.length;
      expect(promptLength).toBeLessThan(20000); // Content should be truncated
    });

    it('should handle null content', async () => {
      // Arrange
      const mockResponse = {
        choices: [{
          message: {
            content: `제목만으로 요약했습니다.

관련코인: BTC
카테고리: 시장동향`
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      // Act
      const result = await service.generateSummary('Bitcoin News', null);

      // Assert
      expect(result.summary).toBeTruthy();
    });

    it('should return fallback summary on API error', async () => {
      // Arrange
      mockOpenAI.chat.completions.create.mockRejectedValue(
        new Error('API request failed')
      );

      // Act
      const result = await service.generateSummary('Test News', 'Test content');

      // Assert
      expect(result.summary).toContain('요약을 생성할 수 없습니다');
      expect(result.relatedCoins).toEqual([]);
      expect(result.category).toBe('market');
    });

    it('should call OpenAI with correct parameters', async () => {
      // Arrange
      const mockResponse = {
        choices: [{
          message: {
            content: `요약본

관련코인: BTC
카테고리: 시장동향`
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      // Act
      await service.generateSummary('Bitcoin Price Surges', 'Bitcoin reached $100k.');

      // Assert
      expect(mockOpenAI.chat.completions.create).toHaveBeenCalledWith({
        model: 'gpt-4o-mini',
        messages: [
          expect.objectContaining({ role: 'system' }),
          expect.objectContaining({ role: 'user' }),
        ],
        temperature: 0.7,
        max_tokens: 500,
      });
    });
  });

  describe('parseSummaryResponse', () => {
    it('should parse correctly formatted response', () => {
      // Arrange
      const response = `비트코인이 상승했습니다. 투자자들이 매수하고 있습니다.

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
      const response = `뉴스 요약 내용입니다. 중요한 뉴스입니다.`;

      // Act
      const result = service.parseSummaryResponse(response);

      // Assert
      expect(result.summary).toContain('뉴스 요약');
      expect(result.relatedCoins).toEqual([]);
      expect(result.category).toBe('market');
    });

    it('should handle missing category', () => {
      // Arrange
      const response = `요약본입니다.

관련코인: BTC`;

      // Act
      const result = service.parseSummaryResponse(response);

      // Assert
      expect(result.summary).toContain('요약본');
      expect(result.relatedCoins).toEqual(['BTC']);
      expect(result.category).toBe('market'); // Default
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

    it('should filter invalid coin symbols', () => {
      // Arrange
      const response = `요약

관련코인: BTC, ETH, INVALID12345, @SOL, A, ABCDEFGHIJK, X`;

      // Act
      const result = service.parseSummaryResponse(response);

      // Assert
      expect(result.relatedCoins).toContain('BTC');
      expect(result.relatedCoins).toContain('ETH');
      expect(result.relatedCoins).not.toContain('INVALID12345');
      expect(result.relatedCoins).not.toContain('@SOL');
      expect(result.relatedCoins).not.toContain('ABCDEFGHIJK');
    });
  });

  describe('generateBatchSummary', () => {
    it('should generate summaries for multiple items', async () => {
      // Arrange
      const items = [
        { title: 'News 1', content: 'Content 1' },
        { title: 'News 2', content: 'Content 2' },
        { title: 'News 3', content: 'Content 3' },
      ];

      const mockResponse = {
        choices: [{
          message: {
            content: `요약본

관련코인: BTC
카테고리: 시장동향`
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);
      vi.useFakeTimers();

      // Act
      const promise = service.generateBatchSummary(items);

      // Fast-forward through delays
      for (let i = 0; i < items.length; i++) {
        await vi.advanceTimersByTimeAsync(100);
      }

      const result = await promise;
      vi.useRealTimers();

      // Assert
      expect(result).toHaveLength(3);
      expect(mockOpenAI.chat.completions.create).toHaveBeenCalledTimes(3);
    });

    it('should handle empty array', async () => {
      // Act
      const result = await service.generateBatchSummary([]);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle null content in items', async () => {
      // Arrange
      const items = [
        { title: 'News 1', content: null },
        { title: 'News 2', content: 'Content 2' },
      ];

      const mockResponse = {
        choices: [{
          message: {
            content: `요약

관련코인: BTC
카테고리: 시장동향`
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);
      vi.useFakeTimers();

      // Act
      const promise = service.generateBatchSummary(items);
      await vi.advanceTimersByTimeAsync(200);
      const result = await promise;
      vi.useRealTimers();

      // Assert
      expect(result).toHaveLength(2);
    });
  });

  describe('edge cases', () => {
    it('should handle empty response from API', async () => {
      // Arrange
      const mockResponse = {
        choices: [{
          message: {
            content: ''
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      // Act
      const result = await service.generateSummary('Test', 'Content');

      // Assert
      expect(result.summary).toBe('');
      expect(result.relatedCoins).toEqual([]);
      expect(result.category).toBe('market');
    });

    it('should handle malformed response', async () => {
      // Arrange
      const mockResponse = {
        choices: [{}] // Missing message.content
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      // Act
      const result = await service.generateSummary('Test', 'Content');

      // Assert
      expect(result.summary).toBe('');
    });

    it('should handle very long titles', async () => {
      // Arrange
      const longTitle = 'A'.repeat(1000);
      const mockResponse = {
        choices: [{
          message: {
            content: `요약

관련코인: BTC
카테고리: 시장동향`
          }
        }]
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      // Act
      const result = await service.generateSummary(longTitle, 'Content');

      // Assert
      expect(result.summary).toBeTruthy();
    });
  });
});
