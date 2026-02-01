// NewsCard component tests
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { NewsCard } from '@/components/news-card'
import type { NewsItem } from '@/lib/types'

// Mock lucide-react icons
vi.mock('lucide-react', () => ({
  Calendar: () => <div data-testid="calendar-icon" />,
  ExternalLink: () => <div data-testid="external-link-icon" />,
  TrendingUp: () => <div data-testid="trending-up-icon" />,
}))

const mockNews: NewsItem = {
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
  category: 'market',
  impact_direction: 'bullish',
  impact_strength: 'high',
  impact_reasoning: 'Strong institutional buying pressure',
  related_coins: ['BTC', 'ETH'],
}

describe('NewsCard', () => {
  it('renders news title correctly', () => {
    render(<NewsCard news={mockNews} />)
    expect(screen.getByText('Bitcoin reaches new all-time high')).toBeInTheDocument()
  })

  it('renders news source and relative time', () => {
    render(<NewsCard news={mockNews} />)
    expect(screen.getByText('CryptoNews')).toBeInTheDocument()
  })

  it('renders category badge when category exists', () => {
    render(<NewsCard news={mockNews} />)
    expect(screen.getByText('시장 동향')).toBeInTheDocument()
  })

  it('renders impact direction badge', () => {
    render(<NewsCard news={mockNews} />)
    expect(screen.getByText('상승')).toBeInTheDocument()
  })

  it('renders related coins badge', () => {
    render(<NewsCard news={mockNews} />)
    expect(screen.getByText(/BTC/)).toBeInTheDocument()
    expect(screen.getByText(/\+1/)).toBeInTheDocument()
  })

  it('renders external link when original_url exists', () => {
    render(<NewsCard news={mockNews} />)
    const link = screen.getByTestId('external-link-icon').closest('a')
    expect(link).toHaveAttribute('href', 'https://example.com/news/1')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('renders summary when content is not available', () => {
    const newsWithoutContent: NewsItem = {
      ...mockNews,
      content: null,
    }
    render(<NewsCard news={newsWithoutContent} />)
    expect(screen.getByText('Bitcoin breaks through $100,000 milestone')).toBeInTheDocument()
  })

  it('renders fallback text when no summary or content', () => {
    const newsWithNoContent: NewsItem = {
      ...mockNews,
      summary: null,
      content: null,
    }
    render(<NewsCard news={newsWithNoContent} />)
    expect(screen.getByText('내용 없음')).toBeInTheDocument()
  })

  it('does not render category badge when category is null', () => {
    const newsWithoutCategory: NewsItem = {
      ...mockNews,
      category: null,
    }
    render(<NewsCard news={newsWithoutCategory} />)
    expect(screen.queryByText('시장 동향')).not.toBeInTheDocument()
  })

  it('does not render impact badge when impact_direction is null', () => {
    const newsWithoutImpact: NewsItem = {
      ...mockNews,
      impact_direction: null,
    }
    render(<NewsCard news={newsWithoutImpact} />)
    expect(screen.queryByText('상승')).not.toBeInTheDocument()
  })

  it('does not render related coins badge when array is empty', () => {
    const newsWithoutCoins: NewsItem = {
      ...mockNews,
      related_coins: [],
    }
    render(<NewsCard news={newsWithoutCoins} />)
    expect(screen.queryByTestId('trending-up-icon')).not.toBeInTheDocument()
  })

  it('links to news detail page', () => {
    render(<NewsCard news={mockNews} />)
    const link = screen.getByText('Bitcoin reaches new all-time high').closest('a')
    expect(link).toHaveAttribute('href', '/news/1')
  })
})
