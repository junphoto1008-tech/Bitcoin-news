// API functions tests
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchNewsList, fetchNewsItem, fetchNewsSummary, searchNews, ApiError } from '@/lib/api'

// Mock fetch globally
const mockFetch = vi.fn()
global.fetch = mockFetch

// Mock data
const mockNewsItems = [
  {
    id: '1',
    title: 'Bitcoin reaches new all-time high',
    content: 'Bitcoin has reached a new all-time high of $100,000...',
    summary: 'Bitcoin breaks through $100,000 milestone',
    source: 'CryptoNews',
    original_url: 'https://example.com/news/1',
    published_at: '2025-01-15T10:00:00Z',
    collected_at: '2025-01-15T10:05:00Z',
    posted_at: '2025-01-15T10:05:00Z',
    created_at: '2025-01-15T10:05:00Z',
    category: 'market' as const,
    impact_direction: 'bullish' as const,
    impact_strength: 'high' as const,
    impact_reasoning: 'Strong institutional buying pressure',
    related_coins: ['BTC', 'ETH'],
  },
  {
    id: '2',
    title: 'SEC approves Bitcoin ETF',
    content: 'The SEC has officially approved spot Bitcoin ETFs...',
    summary: 'Major regulatory breakthrough for cryptocurrency',
    source: 'BlockchainDaily',
    original_url: 'https://example.com/news/2',
    published_at: '2025-01-14T14:30:00Z',
    collected_at: '2025-01-14T14:35:00Z',
    posted_at: '2025-01-14T14:35:00Z',
    created_at: '2025-01-14T14:35:00Z',
    category: 'regulation' as const,
    impact_direction: 'bullish' as const,
    impact_strength: 'high' as const,
    impact_reasoning: 'Institutional adoption expected to increase',
    related_coins: ['BTC'],
  },
  {
    id: '3',
    title: 'Major exchange hack reported',
    content: 'A major cryptocurrency exchange has reported a security breach...',
    summary: 'Security concerns impact market sentiment',
    source: 'CryptoSecurity',
    original_url: 'https://example.com/news/3',
    published_at: '2025-01-13T08:00:00Z',
    collected_at: '2025-01-13T08:05:00Z',
    posted_at: '2025-01-13T08:05:00Z',
    created_at: '2025-01-13T08:05:00Z',
    category: 'security' as const,
    impact_direction: 'bearish' as const,
    impact_strength: 'medium' as const,
    impact_reasoning: 'Short-term negative sentiment',
    related_coins: ['BTC', 'ETH'],
  },
]

describe('API functions', () => {
  beforeEach(() => {
    mockFetch.mockClear()
  })

  describe('fetchNewsList', () => {
    it('fetches news list successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: mockNewsItems,
          pagination: {
            total: 3,
            page: 1,
            limit: 20,
            totalPages: 1,
          },
        }),
      } as Response)

      const result = await fetchNewsList(1, 20)

      expect(result.data).toBeDefined()
      expect(result.data.length).toBe(3)
      expect(result.pagination.total).toBe(3)
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/news?page=1&limit=20')
      )
    })

    it('passes pagination parameters correctly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: mockNewsItems,
          pagination: { total: 3, page: 2, limit: 10, totalPages: 1 },
        }),
      } as Response)

      const result = await fetchNewsList(2, 10)

      expect(result.pagination.page).toBe(2)
      expect(result.pagination.limit).toBe(10)
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('page=2&limit=10')
      )
    })

    it('passes category filter', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: mockNewsItems.filter(n => n.category === 'market'),
          pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
        }),
      } as Response)

      await fetchNewsList(1, 20, { category: 'market' })

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('category=market')
      )
    })

    it('passes coin filter', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: mockNewsItems,
          pagination: { total: 3, page: 1, limit: 20, totalPages: 1 },
        }),
      } as Response)

      await fetchNewsList(1, 20, { coin: 'BTC' })

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('coin=BTC')
      )
    })

    it('throws ApiError on server error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      } as Response)

      await expect(fetchNewsList()).rejects.toThrow(ApiError)
    })
  })

  describe('fetchNewsItem', () => {
    it('fetches single news item successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockNewsItems[0],
      } as Response)

      const result = await fetchNewsItem('1')

      expect(result).toBeDefined()
      expect(result.id).toBe('1')
      expect(result.title).toBe('Bitcoin reaches new all-time high')
    })

    it('throws 404 error for non-existent news', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
      } as Response)

      await expect(fetchNewsItem('999')).rejects.toThrow(ApiError)
    })

    it('throws ApiError with correct status code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      } as Response)

      try {
        await fetchNewsItem('500')
        expect(true).toBe(false)
      } catch (error: any) {
        expect(error).toBeInstanceOf(ApiError)
        expect(error.status).toBe(500)
      }
    })
  })

  describe('fetchNewsSummary', () => {
    it('fetches daily summary successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          period: 'daily',
          startDate: new Date('2025-01-01T00:00:00Z'),
          endDate: new Date('2025-01-15T23:59:59Z'),
          topNews: mockNewsItems,
          marketImpact: {
            bullish: 10,
            bearish: 3,
            neutral: 5,
          },
          topCoins: [
            { coin: 'BTC', count: 15 },
            { coin: 'ETH', count: 8 },
          ],
        }),
      } as Response)

      const result = await fetchNewsSummary('daily')

      expect(result).toBeDefined()
      expect(result.period).toBe('daily')
      expect(result.topNews).toBeDefined()
      expect(result.marketImpact).toBeDefined()
      expect(result.topCoins).toBeDefined()
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/news/summary?period=daily')
      )
    })

    it('fetches weekly summary successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          period: 'weekly',
          startDate: new Date('2025-01-01T00:00:00Z'),
          endDate: new Date('2025-01-15T23:59:59Z'),
          topNews: mockNewsItems,
          marketImpact: { bullish: 10, bearish: 3, neutral: 5 },
          topCoins: [{ coin: 'BTC', count: 15 }],
        }),
      } as Response)

      const result = await fetchNewsSummary('weekly')

      expect(result).toBeDefined()
      expect(result.period).toBe('weekly')
    })

    it('includes market impact statistics', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          period: 'daily',
          startDate: new Date('2025-01-01'),
          endDate: new Date('2025-01-15'),
          topNews: mockNewsItems,
          marketImpact: { bullish: 10, bearish: 3, neutral: 5 },
          topCoins: [{ coin: 'BTC', count: 15 }],
        }),
      } as Response)

      const result = await fetchNewsSummary()

      expect(result.marketImpact.bullish).toBeDefined()
      expect(result.marketImpact.bearish).toBeDefined()
      expect(result.marketImpact.neutral).toBeDefined()
    })

    it('includes top coins list', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          period: 'daily',
          startDate: new Date('2025-01-01'),
          endDate: new Date('2025-01-15'),
          topNews: mockNewsItems,
          marketImpact: { bullish: 10, bearish: 3, neutral: 5 },
          topCoins: [
            { coin: 'BTC', count: 15 },
            { coin: 'ETH', count: 8 },
          ],
        }),
      } as Response)

      const result = await fetchNewsSummary()

      expect(result.topCoins.length).toBeGreaterThan(0)
      expect(result.topCoins[0]).toHaveProperty('coin')
      expect(result.topCoins[0]).toHaveProperty('count')
    })
  })

  describe('searchNews', () => {
    const mockNews = [
      {
        id: '1',
        title: 'Bitcoin reaches new all-time high',
        summary: 'BTC breaks $100k',
        content: 'Bitcoin content here',
        related_coins: ['BTC', 'ETH'],
      },
      {
        id: '2',
        title: 'Ethereum upgrade scheduled',
        summary: 'ETH network update',
        content: 'Ethereum content here',
        related_coins: ['ETH'],
      },
    ] as any[]

    it('returns all news for empty query', () => {
      const result = searchNews(mockNews, '')
      expect(result).toHaveLength(2)
    })

    it('filters by title', () => {
      const result = searchNews(mockNews, 'bitcoin')
      expect(result).toHaveLength(1)
      expect(result[0].title).toContain('Bitcoin')
    })

    it('filters by summary', () => {
      const result = searchNews(mockNews, 'network')
      expect(result).toHaveLength(1)
      expect(result[0].summary).toContain('network')
    })

    it('filters by content', () => {
      const result = searchNews(mockNews, 'content here')
      expect(result).toHaveLength(2)
    })

    it('filters by related coins', () => {
      const result = searchNews(mockNews, 'eth')
      expect(result).toHaveLength(2)
    })

    it('is case insensitive', () => {
      const result = searchNews(mockNews, 'BITCOIN')
      expect(result).toHaveLength(1)
    })

    it('trims whitespace from query', () => {
      const result = searchNews(mockNews, '  bitcoin  ')
      expect(result).toHaveLength(1)
    })

    it('returns empty array for no matches', () => {
      const result = searchNews(mockNews, 'nonexistent')
      expect(result).toHaveLength(0)
    })
  })
})
