/**
 * Test Utilities and Mocks
 *
 * Shared test utilities, factory functions, and mocks for backend tests
 */

import { vi } from 'vitest';
import type { RawNews, NewsTable } from '../../src/types/news.js';

/**
 * Mock news item factory
 */
export function createMockRawNews(overrides: Partial<RawNews> = {}): RawNews {
  return {
    title: 'Bitcoin Reaches New All-Time High',
    content: 'Bitcoin has surged to a new all-time high driven by institutional demand.',
    source: 'TestNewsAPI',
    originalUrl: 'https://example.com/news/btc-ath',
    publishedAt: new Date('2024-01-15T10:00:00Z'),
    ...overrides,
  };
}

/**
 * Mock news table item factory
 */
export function createMockNewsTable(overrides: Partial<NewsTable> = {}): NewsTable {
  return {
    id: '550e8400-e29b-41d4-a716-446655440000',
    title: 'Bitcoin Reaches New All-Time High',
    content: 'Bitcoin has surged to a new all-time high driven by institutional demand.',
    summary: null,
    source: 'TestNewsAPI',
    originalUrl: 'https://example.com/news/btc-ath',
    publishedAt: new Date('2024-01-15T10:00:00Z'),
    collectedAt: new Date('2024-01-15T10:05:00Z'),
    postedAt: null,
    createdAt: new Date('2024-01-15T10:05:00Z'),
    category: 'market',
    relatedCoins: ['BTC', 'ETH'],
    impactDirection: 'bullish',
    impactStrength: 'high',
    impactReasoning: 'Strong institutional buying pressure',
    ...overrides,
  };
}

/**
 * Create multiple mock news items
 */
export function createMockNewsArray(count: number, overrides: Partial<NewsTable> = {}): NewsTable[] {
  return Array.from({ length: count }, (_, i) =>
    createMockNewsTable({
      id: `550e8400-e29b-41d4-a716-44665544${i.toString().padStart(4, '0')}`,
      title: `News Item ${i + 1}`,
      originalUrl: `https://example.com/news/${i + 1}`,
      ...overrides,
    })
  );
}

/**
 * Mock database chain builder
 */
export function createMockDbChain() {
  const mockData: any[] = [];
  let shouldReturnEmpty = false;

  return {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    offset: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    execute: vi.fn().mockResolvedValue(undefined),

    // Helper methods
    withData(data: any[]) {
      mockData.push(...data);
      return this;
    },

    withEmptyResponse() {
      shouldReturnEmpty = true;
      return this;
    },

    resolveWith(data: any[]) {
      mockDb.limit.mockResolvedValue(shouldReturnEmpty ? [] : data);
      shouldReturnEmpty = false;
    },

    reset() {
      mockData.length = 0;
      shouldReturnEmpty = false;
    },
  };
}

/**
 * Mock OpenAI API response factory
 */
export function createMockOpenAIResponse(summary: string, coins: string[] = ['BTC'], category: string = 'market') {
  return {
    choices: [{
      message: {
        content: `${summary}

관련코인: ${coins.join(', ')}
카테고리: ${category === 'market' ? '시장동향' :
              category === 'regulation' ? '규제' :
              category === 'exchange' ? '거래소' :
              category === 'defi' ? 'DeFi' :
              category === 'nft' ? 'NFT' :
              category === 'technology' ? '기술' :
              category === 'security' ? '보안' : '시장동향'}`
      }
    }]
  };
}

/**
 * Mock Telegram bot factory
 */
export function createMockTelegramBot() {
  return {
    api: {
      sendMessage: vi.fn().mockResolvedValue({ message_id: 123 }),
      getMe: vi.fn().mockResolvedValue({
        id: 123456789,
        first_name: 'Test Bot',
        username: 'test_bot',
      }),
    },
    catch: vi.fn(),
  };
}

/**
 * Mock news source factory
 */
export function createMockNewsSource(newsItems: RawNews[] = []) {
  return {
    name: 'MockNewsAPI',
    fetch: vi.fn().mockResolvedValue(newsItems.length > 0 ? newsItems : [createMockRawNews()]),
  };
}

/**
 * Mock failing news source factory
 */
export function createFailingNewsSource(errorMessage: string = 'API Error') {
  return {
    name: 'FailingAPI',
    fetch: vi.fn().mockRejectedValue(new Error(errorMessage)),
  };
}

/**
 * Common test data sets
 */
export const testNewsData = {
  bitcoin: {
    title: 'Bitcoin Surges Past $100,000',
    content: 'Bitcoin has reached a historic milestone...',
    source: 'CryptoNewsAPI',
    originalUrl: 'https://crypto.com/news/btc-100k',
    publishedAt: new Date('2024-01-15T10:00:00Z'),
  },
  ethereum: {
    title: 'Ethereum Upgrade Scheduled',
    content: 'The next Ethereum upgrade will bring...',
    source: 'CryptoNewsAPI',
    originalUrl: 'https://crypto.com/news/eth-upgrade',
    publishedAt: new Date('2024-01-15T11:00:00Z'),
  },
  regulation: {
    title: 'SEC Approves New Crypto Regulations',
    content: 'The Securities and Exchange Commission...',
    source: 'RegulatoryNews',
    originalUrl: 'https://regulatory.com/sec-approval',
    publishedAt: new Date('2024-01-15T12:00:00Z'),
  },
  security: {
    title: 'Major Exchange Reports Security Breach',
    content: 'A leading cryptocurrency exchange has reported...',
    source: 'SecurityNews',
    originalUrl: 'https://security.com/breach-report',
    publishedAt: new Date('2024-01-15T13:00:00Z'),
  },
};

/**
 * Wait for a specified number of milliseconds (useful for async tests)
 */
export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Create a mock database client with proper chaining
 */
export const mockDb = {
  select: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  delete: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn().mockReturnThis(),
  orderBy: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  offset: vi.fn().mockReturnThis(),
  values: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
  execute: vi.fn().mockResolvedValue(undefined),
};

/**
 * Reset all mocks
 */
export function resetAllMocks() {
  vi.clearAllMocks();
  mockDb.select.mockReturnThis();
  mockDb.insert.mockReturnThis();
  mockDb.update.mockReturnThis();
  mockDb.delete.mockReturnThis();
  mockDb.from.mockReturnThis();
  mockDb.where.mockReturnThis();
  mockDb.orderBy.mockReturnThis();
  mockDb.limit.mockReturnThis();
  mockDb.offset.mockReturnThis();
  mockDb.values.mockReturnThis();
  mockDb.set.mockReturnThis();
}

/**
 * Common test scenarios
 */
export const testScenarios = {
  successfulCollection: {
    totalCollected: 5,
    newItems: 5,
    duplicatesFound: 0,
    errors: [],
  },
  partialFailure: {
    totalCollected: 5,
    newItems: 3,
    duplicatesFound: 1,
    errors: [
      {
        source: 'FailingAPI',
        error: 'Connection timeout',
      },
    ],
  },
  allDuplicates: {
    totalCollected: 5,
    newItems: 0,
    duplicatesFound: 5,
    errors: [],
  },
};
