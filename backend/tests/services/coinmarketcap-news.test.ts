/**
 * Test Suite: CoinMarketCap News Service
 *
 * Tests the CoinMarketCap API integration with:
 * - Retry logic with exponential backoff
 * - Rate limiting handling
 * - Circuit breaker pattern
 * - Error categorization
 * - Data transformation and filtering
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  CoinMarketCapNews,
  CoinMarketCapError,
  CoinMarketCapErrorType,
  type CoinMarketCapNewsConfig,
} from '../../src/services/sources/coinmarketcap-news.service.js';
import type { RawNews } from '../../src/types/news.js';

// Mock fetch to avoid actual API calls
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('CoinMarketCapNews', () => {
  let service: CoinMarketCapNews;
  const validConfig: CoinMarketCapNewsConfig = {
    apiKey: 'test-api-key-12345',
    baseURL: 'https://test-api.coinmarketcap.com/v1',
    timeout: 5000,
  };

  // Sample API response
  const sampleApiResponse = {
    status: {
      timestamp: '2024-01-01T00:00:00.000Z',
      error_code: 0,
      error_message: '',
      elapsed: 50,
      credit_count: 1,
    },
    data: [
      {
        id: '1',
        title: 'Bitcoin Surges to New All-Time High',
        url: 'https://example.com/bitcoin-surges',
        source: 'CryptoNews',
        createdAt: '2024-01-01T00:00:00.000Z',
        subTitle: 'Bitcoin reaches new price milestone amid strong institutional demand',
        meta: {
          sourceDomain: 'cryptonews.com',
        },
        symbols: ['BTC', 'ETH'],
      },
      {
        id: '2',
        title: 'Ethereum Upgrade Successful',
        url: 'https://example.com/ethereum-upgrade',
        source: 'BlockchainDaily',
        createdAt: '2024-01-01T01:00:00.000Z',
        subTitle: 'Latest network upgrade completed without issues',
        meta: {
          sourceDomain: 'blockchaindaily.com',
        },
      },
      {
        id: '3',
        title: 'Traditional Stock Market News',
        url: 'https://example.com/stock-news',
        source: 'FinanceDaily',
        createdAt: '2024-01-01T02:00:00.000Z',
        subTitle: 'S&P 500 reaches new high',
        meta: {
          sourceDomain: 'financedaily.com',
        },
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Don't use fake timers globally as it causes issues with async/await
  });

  describe('constructor', () => {
    it('should initialize with default options', () => {
      // Act
      service = new CoinMarketCapNews(validConfig);

      // Assert
      expect(service).toBeDefined();
      expect(service.isHealthy()).toBe(true);
      expect(service.getCircuitState()).toBe('CLOSED');
    });

    it('should accept custom retry configuration', () => {
      // Act
      const customService = new CoinMarketCapNews({
        ...validConfig,
        retry: {
          maxAttempts: 5,
          initialDelayMs: 2000,
          maxDelayMs: 20000,
          backoffMultiplier: 3,
        },
      });

      // Assert
      expect(customService).toBeDefined();
    });

    it('should accept custom circuit breaker configuration', () => {
      // Act
      const customService = new CoinMarketCapNews({
        ...validConfig,
        circuitBreaker: {
          failureThreshold: 10,
          recoveryTimeoutMs: 120000,
          halfOpenMaxCalls: 5,
        },
      });

      // Assert
      expect(customService).toBeDefined();
    });

    it('should throw error when API key is not provided', () => {
      // Act & Assert
      expect(() => new CoinMarketCapNews({ apiKey: '' })).toThrow(CoinMarketCapError);
    });
  });

  describe('fetch - successful requests', () => {
    beforeEach(() => {
      service = new CoinMarketCapNews(validConfig);
    });

    it('should fetch news from the API', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => sampleApiResponse,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(Array.isArray(news)).toBe(true);
      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('limit=10'),
        expect.objectContaining({
          headers: expect.objectContaining({
            'X-CMC_PRO_API_KEY': 'test-api-key-12345',
          }),
        })
      );
    });

    it('should transform API response to RawNews format', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => sampleApiResponse,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news.length).toBe(2); // Only crypto-related news
      expect(news[0]).toMatchObject({
        title: 'Bitcoin Surges to New All-Time High',
        source: 'cryptonews.com',
        originalUrl: 'https://example.com/bitcoin-surges',
        content: 'Bitcoin reaches new price milestone amid strong institutional demand',
      });
      expect(news[0].publishedAt).toBeInstanceOf(Date);
    });

    it('should filter out non-crypto news', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => sampleApiResponse,
      });

      // Act
      const news = await service.fetch(10);

      // Assert - Traditional stock news should be filtered out
      expect(news.length).toBe(2);
      expect(news.some((item) => item.title.includes('Stock Market'))).toBe(false);
    });

    it('should handle empty response from API', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          status: {
            timestamp: '2024-01-01T00:00:00.000Z',
            error_code: 0,
            error_message: '',
            elapsed: 50,
            credit_count: 0,
          },
          data: [],
        }),
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news).toEqual([]);
    });

    it('should limit results via API parameter', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => sampleApiResponse,
      });

      // Act
      await service.fetch(1);

      // Assert - The limit parameter is sent to the API
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('limit=1'),
        expect.any(Object)
      );
    });

    it('should cap limit at 100', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => sampleApiResponse,
      });

      // Act
      await service.fetch(200);

      // Assert - URL should have limit=100 (max)
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('limit=100'),
        expect.any(Object)
      );
    });
  });

  describe('fetch - retry logic', () => {
    beforeEach(() => {
      service = new CoinMarketCapNews({
        ...validConfig,
        retry: {
          maxAttempts: 3,
          initialDelayMs: 10, // Short delay for tests
          maxDelayMs: 100,
          backoffMultiplier: 2,
        },
      });
    });

    it('should retry on network error', async () => {
      // Arrange
      mockFetch
        .mockRejectedValueOnce(new TypeError('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => sampleApiResponse,
        });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(news.length).toBeGreaterThan(0);
    }, 10000);

    it('should retry on server error (500)', async () => {
      // Arrange
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          statusText: 'Internal Server Error',
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => sampleApiResponse,
        });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(news.length).toBeGreaterThan(0);
    });

    it('should respect max retry attempts', async () => {
      // Arrange
      mockFetch.mockRejectedValue(new TypeError('Network error'));

      // Act & Assert
      await expect(service.fetch(10)).rejects.toThrow();
      expect(mockFetch).toHaveBeenCalledTimes(3); // Initial + 2 retries
    }, 10000);

    it('should not retry on authentication errors (401)', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
      });

      // Act & Assert
      await expect(service.fetch(10)).rejects.toThrow();
      expect(mockFetch).toHaveBeenCalledTimes(1); // No retries
    });
  });

  describe('fetch - error handling', () => {
    // Use a service with fast retry config for error tests
    beforeEach(() => {
      service = new CoinMarketCapNews({
        ...validConfig,
        retry: {
          maxAttempts: 2,
          initialDelayMs: 10,
          maxDelayMs: 50,
          backoffMultiplier: 2,
        },
      });
    });

    it('should throw CoinMarketCapError for 401 unauthorized', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
      });

      // Act & Assert
      const promise = service.fetch(10);
      await expect(promise).rejects.toThrow(CoinMarketCapError);
      await expect(promise).rejects.toMatchObject({
        type: CoinMarketCapErrorType.AUTHENTICATION,
        statusCode: 401,
        retryable: false,
      });
    });

    it('should throw CoinMarketCapError for 403 forbidden', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
      });

      // Act & Assert
      await expect(service.fetch(10)).rejects.toMatchObject({
        type: CoinMarketCapErrorType.AUTHENTICATION,
        statusCode: 403,
        retryable: false,
      });
    });

    it('should throw retryable error for 429 rate limit after retries', async () => {
      // Arrange - Mock multiple 429 responses to exhaust retries
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 429,
          statusText: 'Too Many Requests',
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 429,
          statusText: 'Too Many Requests',
        });

      // Act & Assert
      await expect(service.fetch(10)).rejects.toMatchObject({
        type: CoinMarketCapErrorType.RATE_LIMIT,
        statusCode: 429,
        retryable: true,
      });
    }, 10000);

    it('should handle API error codes in response', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          status: {
            timestamp: '2024-01-01T00:00:00.000Z',
            error_code: 1001,
            error_message: 'Invalid API key',
            elapsed: 50,
            credit_count: 0,
          },
          data: [],
        }),
      });

      // Act & Assert
      await expect(service.fetch(10)).rejects.toMatchObject({
        type: CoinMarketCapErrorType.AUTHENTICATION,
        message: expect.stringContaining('Invalid API key'),
      });
    });

    it('should handle network errors after retries', async () => {
      // Arrange - Mock multiple failures to exhaust retries
      mockFetch
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        .mockRejectedValueOnce(new TypeError('Failed to fetch'));

      // Act & Assert
      await expect(service.fetch(10)).rejects.toMatchObject({
        type: CoinMarketCapErrorType.NETWORK,
        retryable: true,
      });
    }, 10000);
  });

  describe('circuit breaker', () => {
    beforeEach(() => {
      service = new CoinMarketCapNews({
        ...validConfig,
        retry: {
          maxAttempts: 1, // Don't retry for faster circuit breaker tests
          initialDelayMs: 10,
          maxDelayMs: 10,
          backoffMultiplier: 1,
        },
        circuitBreaker: {
          failureThreshold: 3,
          recoveryTimeoutMs: 100, // Very short for tests
          halfOpenMaxCalls: 2,
        },
      });
    });

    it('should open circuit after failure threshold', async () => {
      // Arrange
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      // Act - Trigger failures
      for (let i = 0; i < 3; i++) {
        try {
          await service.fetch(10);
        } catch {
          // Expected to fail
        }
      }

      // Assert
      expect(service.getCircuitState()).toBe('OPEN');
      expect(service.isHealthy()).toBe(false);
    }, 10000);

    it('should reject requests when circuit is open', async () => {
      // Arrange - Open the circuit
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      for (let i = 0; i < 3; i++) {
        try {
          await service.fetch(10);
        } catch {
          // Expected to fail
        }
      }

      // Act & Assert - Next request should fail immediately
      await expect(service.fetch(10)).rejects.toMatchObject({
        type: CoinMarketCapErrorType.SERVER,
        message: expect.stringContaining('Circuit breaker'),
      });
      expect(mockFetch).toHaveBeenCalledTimes(3); // No additional call made
    }, 10000);

    it('should transition to half-open after recovery timeout', async () => {
      // Arrange - Open the circuit
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      for (let i = 0; i < 3; i++) {
        try {
          await service.fetch(10);
        } catch {
          // Expected to fail
        }
      }

      // Wait for recovery timeout (100ms)
      await new Promise((resolve) => setTimeout(resolve, 150));

      // Assert - Still open until next request
      expect(service.getCircuitState()).toBe('OPEN');

      // Next request should transition to half-open
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => sampleApiResponse,
      });

      await service.fetch(10);
      expect(service.getCircuitState()).toBe('HALF_OPEN');
    }, 10000);

    it('should close circuit after successful requests in half-open', async () => {
      // Arrange - Open circuit
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          statusText: 'Internal Server Error',
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          statusText: 'Internal Server Error',
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          statusText: 'Internal Server Error',
        })
        .mockResolvedValue({
          ok: true,
          status: 200,
          json: async () => sampleApiResponse,
        });

      // Open circuit
      for (let i = 0; i < 3; i++) {
        try {
          await service.fetch(10);
        } catch {
          // Expected
        }
      }

      // Wait for recovery timeout
      await new Promise((resolve) => setTimeout(resolve, 150));

      // Make successful requests in half-open
      await service.fetch(10); // Half-open (1/2)
      await service.fetch(10); // Half-open (2/2) - should close circuit

      // Assert
      expect(service.getCircuitState()).toBe('CLOSED');
    }, 10000);

    it('should allow manual circuit breaker reset', async () => {
      // Arrange - Open circuit
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      for (let i = 0; i < 3; i++) {
        try {
          await service.fetch(10);
        } catch {
          // Expected
        }
      }

      // Act
      service.resetCircuitBreaker();

      // Assert
      expect(service.getCircuitState()).toBe('CLOSED');
      expect(service.isHealthy()).toBe(true);
    }, 10000);
  });

  describe('data transformation', () => {
    beforeEach(() => {
      service = new CoinMarketCapNews(validConfig);
    });

    it('should handle items with missing subTitle', async () => {
      // Arrange
      const responseWithoutSubtitle = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: 'Bitcoin News',
            url: 'https://example.com/btc',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithoutSubtitle,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news[0].content).toBeNull();
    });

    it('should handle items with missing meta.sourceDomain', async () => {
      // Arrange
      const responseWithoutMeta = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: 'Bitcoin News',
            url: 'https://example.com/btc',
            source: 'TestSource',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithoutMeta,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news[0].source).toBe('TestSource');
    });

    it('should filter items with empty title or URL', async () => {
      // Arrange
      const responseWithInvalidItems = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: '',
            url: 'https://example.com/1',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
          {
            id: '2',
            title: 'Bitcoin News',
            url: '',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
          {
            id: '3',
            title: 'Valid Bitcoin News',
            url: 'https://example.com/3',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithInvalidItems,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news.length).toBe(1);
      expect(news[0].title).toBe('Valid Bitcoin News');
    });

    it('should clean titles with extra whitespace', async () => {
      // Arrange
      const responseWithMessyTitle = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: '  Bitcoin    News   with   spaces  ',
            url: 'https://example.com/btc',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithMessyTitle,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news[0].title).toBe('Bitcoin News with spaces');
    });

    it('should truncate long titles', async () => {
      // Arrange - Add crypto keyword so it passes the filter
      const longTitle = 'Bitcoin ' + 'A'.repeat(600);
      const responseWithLongTitle = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: longTitle,
            url: 'https://example.com/btc',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithLongTitle,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news[0].title.length).toBe(500);
    });

    it('should handle invalid date strings', async () => {
      // Arrange
      const responseWithInvalidDate = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: 'Bitcoin News',
            url: 'https://example.com/btc',
            source: 'Test',
            createdAt: 'invalid-date',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithInvalidDate,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news[0].publishedAt).toBeNull();
    });
  });

  describe('crypto keyword filtering', () => {
    beforeEach(() => {
      service = new CoinMarketCapNews(validConfig);
    });

    it('should include Bitcoin-related news', async () => {
      // Arrange
      const responseWithBitcoinNews = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: 'Bitcoin Price Analysis',
            url: 'https://example.com/btc',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithBitcoinNews,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news.length).toBe(1);
    });

    it('should include Ethereum-related news', async () => {
      // Arrange
      const responseWithEthereumNews = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: 'Ethereum Gas Fees Drop',
            url: 'https://example.com/eth',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithEthereumNews,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news.length).toBe(1);
    });

    it('should include DeFi-related news', async () => {
      // Arrange
      const responseWithDeFiNews = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: 'New DeFi Protocol Launches',
            url: 'https://example.com/defi',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithDeFiNews,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news.length).toBe(1);
    });

    it('should include NFT-related news', async () => {
      // Arrange
      const responseWithNFTNews = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: 'NFT Sales Surge',
            url: 'https://example.com/nft',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithNFTNews,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news.length).toBe(1);
    });

    it('should exclude non-crypto news', async () => {
      // Arrange
      const responseWithNonCryptoNews = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: 'Traditional Stock Market Update',
            url: 'https://example.com/stocks',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
          {
            id: '2',
            title: 'Real Estate Market Trends',
            url: 'https://example.com/realestate',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithNonCryptoNews,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news.length).toBe(0);
    });

    it('should check subTitle for crypto keywords', async () => {
      // Arrange
      const responseWithCryptoInSubtitle = {
        ...sampleApiResponse,
        data: [
          {
            id: '1',
            title: 'Market Update',
            url: 'https://example.com/market',
            source: 'Test',
            createdAt: '2024-01-01T00:00:00.000Z',
            subTitle: 'Bitcoin and Ethereum show strong performance',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => responseWithCryptoInSubtitle,
      });

      // Act
      const news = await service.fetch(10);

      // Assert
      expect(news.length).toBe(1);
    });
  });

  describe('integration tests', () => {
    it('should work as NewsSource with NewsCollector', async () => {
      // Arrange
      service = new CoinMarketCapNews(validConfig);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => sampleApiResponse,
      });

      // Act - Use as NewsSource
      const newsSource = {
        name: 'CoinMarketCap',
        fetch: () => service.fetch(10),
      };

      const news = await newsSource.fetch();

      // Assert
      expect(Array.isArray(news)).toBe(true);
      expect(news.length).toBeGreaterThan(0);
      expect(news[0]).toMatchObject({
        title: expect.any(String),
        source: expect.any(String),
        originalUrl: expect.any(String),
      });
    });
  });
});
