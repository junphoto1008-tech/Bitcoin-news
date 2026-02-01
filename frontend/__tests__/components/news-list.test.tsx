// NewsList component tests
import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { NewsList } from '@/components/news-list'

// Mock components
vi.mock('@/components/news-card', () => ({
  NewsCard: ({ news }: { news: any }) => (
    <div data-testid="news-card" data-id={news.id}>
      {news.title}
    </div>
  ),
}))

// Mock the API module
const mockFetchNewsList = vi.fn()
vi.mock('@/lib/api', () => ({
  fetchNewsList: () => mockFetchNewsList(),
  searchNews: vi.fn((news: any[]) => news),
}))

// Mock next/navigation
const mockSearchParams = {
  get: vi.fn(() => null),
  toString: vi.fn(() => ''),
}

vi.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
}))

describe('NewsList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchParams.get.mockReturnValue(null)
    mockSearchParams.toString.mockReturnValue('')
  })

  it('renders news list after loading', async () => {
    mockFetchNewsList.mockResolvedValueOnce({
      data: [
        { id: '1', title: 'News 1' },
        { id: '2', title: 'News 2' },
        { id: '3', title: 'News 3' },
      ],
      pagination: { total: 3, page: 1, limit: 20, totalPages: 1 },
    })

    render(<NewsList />)

    await waitFor(() => {
      expect(screen.getByText(/총.*개의 뉴스/)).toBeInTheDocument()
    })

    const newsCards = screen.getAllByTestId('news-card')
    expect(newsCards).toHaveLength(3)
  })

  it('displays total count', async () => {
    mockFetchNewsList.mockResolvedValueOnce({
      data: [{ id: '1', title: 'News 1' }],
      pagination: { total: 3, page: 1, limit: 20, totalPages: 1 },
    })

    render(<NewsList />)

    await waitFor(() => {
      expect(screen.getByText('총 3개의 뉴스')).toBeInTheDocument()
    })
  })

  it('shows empty state when no news found', async () => {
    mockFetchNewsList.mockResolvedValueOnce({
      data: [],
      pagination: { total: 0, page: 1, limit: 20, totalPages: 0 },
    })

    render(<NewsList />)

    await waitFor(() => {
      expect(screen.getByText('뉴스가 없습니다.')).toBeInTheDocument()
    })
  })

  it('shows error message on API failure', async () => {
    const error = new Error('API Error')
    mockFetchNewsList.mockRejectedValueOnce(error)

    render(<NewsList />)

    await waitFor(() => {
      expect(screen.getByText('API Error')).toBeInTheDocument()
    })
  })

  it('shows pagination info when totalPages > 1', async () => {
    mockFetchNewsList.mockResolvedValueOnce({
      data: [{ id: '1', title: 'News 1' }],
      pagination: { total: 40, page: 1, limit: 20, totalPages: 2 },
    })

    render(<NewsList />)

    await waitFor(() => {
      // Should have rendered the content with pagination info
      expect(screen.getByText(/1 \/ 2/)).toBeInTheDocument()
    })
  })

  it('renders in loading state initially', () => {
    // Don't resolve the promise, keeping it in loading state
    mockFetchNewsList.mockReturnValueOnce(
      new Promise(() => {}) // Never resolves
    )

    const { container } = render(<NewsList />)
    // Should show skeletons in loading state
    expect(container.querySelector('.grid')).toBeInTheDocument()
  })
})
