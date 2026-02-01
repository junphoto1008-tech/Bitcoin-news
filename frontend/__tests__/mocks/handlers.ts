// MSW handlers for API mocking
import { http, HttpResponse } from 'msw'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

// Mock news data
export const mockNewsItems = [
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

export const mockNewsListResponse = {
  data: mockNewsItems,
  pagination: {
    total: 3,
    page: 1,
    limit: 20,
    totalPages: 1,
  },
}

// MSW handlers
export const handlers = [
  // GET /api/news - List news
  http.get(`${API_BASE_URL}/api/news`, ({ request }) => {
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const category = url.searchParams.get('category')
    const coin = url.searchParams.get('coin')

    let filteredData = [...mockNewsItems]

    if (category) {
      filteredData = filteredData.filter(item => item.category === category)
    }

    if (coin) {
      filteredData = filteredData.filter(item =>
        item.related_coins?.includes(coin)
      )
    }

    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedData = filteredData.slice(startIndex, endIndex)

    return HttpResponse.json({
      data: paginatedData,
      pagination: {
        total: filteredData.length,
        page,
        limit,
        totalPages: Math.ceil(filteredData.length / limit),
      },
    })
  }),

  // GET /api/news/:id - Get single news item
  http.get(`${API_BASE_URL}/api/news/:id`, ({ params }) => {
    const newsItem = mockNewsItems.find(item => item.id === params.id)

    if (!newsItem) {
      return HttpResponse.json(
        { error: 'News not found' },
        { status: 404 }
      )
    }

    return HttpResponse.json(newsItem)
  }),

  // GET /api/news/summary - Get news summary
  http.get(`${API_BASE_URL}/api/news/summary`, ({ request }) => {
    const url = new URL(request.url)
    const period = url.searchParams.get('period') || 'daily'

    return HttpResponse.json({
      period,
      startDate: new Date('2025-01-01T00:00:00Z'),
      endDate: new Date('2025-01-15T23:59:59Z'),
      topNews: mockNewsItems.slice(0, 5),
      marketImpact: {
        bullish: 10,
        bearish: 3,
        neutral: 5,
      },
      topCoins: [
        { coin: 'BTC', count: 15 },
        { coin: 'ETH', count: 8 },
        { coin: 'SOL', count: 5 },
      ],
    })
  }),
]
