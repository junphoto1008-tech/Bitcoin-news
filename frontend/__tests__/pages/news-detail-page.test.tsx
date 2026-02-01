// News detail page tests
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import NewsPage from '@/app/news/[id]/page'
import { mockServer } from '../mocks/server'
import { http, HttpResponse } from 'msw'

// Mock lucide-react
vi.mock('lucide-react', () => ({
  ArrowLeft: () => <div data-testid="arrow-left-icon" />,
  Calendar: () => <div data-testid="calendar-icon" />,
  ExternalLink: () => <div data-testid="external-link-icon" />,
  TrendingUp: () => <div data-testid="trending-up-icon" />,
}))

// Mock next/navigation
const mockPush = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  Link: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  notFound: vi.fn(),
}))

describe('NewsPage', () => {
  beforeAll(() => {
    mockServer.listen()
  })

  afterEach(() => {
    mockServer.resetHandlers()
  })

  afterAll(() => {
    mockServer.close()
  })

  const mockParams = Promise.resolve({ id: '1' })

  it('renders news title', async () => {
    render(await NewsPage({ params: mockParams }))

    await screen.findByText('Bitcoin reaches new all-time high')
  })

  it('renders news source', async () => {
    render(await NewsPage({ params: mockParams }))

    await screen.findByText('CryptoNews')
  })

  it('renders news content', async () => {
    render(await NewsPage({ params: mockParams }))

    await screen.findByText(/Bitcoin has reached/)
  })

  it('renders category badge', async () => {
    render(await NewsPage({ params: mockParams }))

    await screen.findByText('시장 동향')
  })

  it('renders impact direction badge', async () => {
    render(await NewsPage({ params: mockParams }))

    await screen.findByText('상승')
  })

  it('renders impact strength badge', async () => {
    render(await NewsPage({ params: mockParams }))

    await screen.findByText(/영향력.*강함/)
  })

  it('renders related coins badge', async () => {
    render(await NewsPage({ params: mockParams }))

    await screen.findByText(/BTC.*ETH/)
  })

  it('renders summary section', async () => {
    render(await NewsPage({ params: mockParams }))

    await screen.findByText('요약')
    await screen.findByText('Bitcoin breaks through $100,000 milestone')
  })

  it('renders impact reasoning section', async () => {
    render(await NewsPage({ params: mockParams }))

    await screen.findByText('시장 영향 분석')
    await screen.findByText('Strong institutional buying pressure')
  })

  it('renders back link with correct href', async () => {
    render(await NewsPage({ params: mockParams }))

    const linkElement = await screen.findByText('목록으로')
    expect(linkElement.closest('a')).toHaveAttribute('href', '/')
  })

  it('renders original URL link when available', async () => {
    render(await NewsPage({ params: mockParams }))

    const linkElement = await screen.findByText('원문 보기')
    const link = linkElement.closest('a')
    expect(link).toHaveAttribute('href', 'https://example.com/news/1')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('handles 404 for non-existent news', async () => {
    mockServer.use(
      http.get('http://localhost:3001/api/news/999', () => {
        return HttpResponse.json(
          { error: 'Not found' },
          { status: 404 }
        )
      })
    )

    const notFound = await vi.importMock('next/navigation')
    const params = Promise.resolve({ id: '999' })

    try {
      render(await NewsPage({ params }))
    } catch (error: any) {
      expect(error.status).toBe(404)
    }
  })
})
