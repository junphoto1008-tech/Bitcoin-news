// Home page tests
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import HomePage from '@/app/page'
import { mockServer } from '../mocks/server'

// Mock components
vi.mock('@/components/news-list', () => ({
  NewsList: () => <div data-testid="news-list">News List Component</div>,
}))

vi.mock('@/components/search-bar', () => ({
  SearchBar: () => <div data-testid="search-bar">Search Bar Component</div>,
}))

vi.mock('@/components/category-filter', () => ({
  CategoryFilter: () => <div data-testid="category-filter">Category Filter Component</div>,
}))

vi.mock('@/components/theme-toggle', () => ({
  ThemeToggle: () => <div data-testid="theme-toggle">Theme Toggle Component</div>,
}))

describe('HomePage', () => {
  beforeAll(() => {
    mockServer.listen()
  })

  afterEach(() => {
    mockServer.resetHandlers()
  })

  afterAll(() => {
    mockServer.close()
  })

  it('renders main heading', () => {
    render(<HomePage />)
    expect(screen.getByText('비트코인 뉴스')).toBeInTheDocument()
  })

  it('renders subtitle', () => {
    render(<HomePage />)
    expect(screen.getByText('최신 암호화폐 뉴스와 시장 동향을 한눈에')).toBeInTheDocument()
  })

  it('renders SearchBar component', () => {
    render(<HomePage />)
    expect(screen.getByTestId('search-bar')).toBeInTheDocument()
  })

  it('renders CategoryFilter component', () => {
    render(<HomePage />)
    expect(screen.getByTestId('category-filter')).toBeInTheDocument()
  })

  it('renders ThemeToggle component', () => {
    render(<HomePage />)
    expect(screen.getByTestId('theme-toggle')).toBeInTheDocument()
  })

  it('renders NewsList component', () => {
    render(<HomePage />)
    expect(screen.getByTestId('news-list')).toBeInTheDocument()
  })

  it('renders daily summary link', () => {
    render(<HomePage />)
    const link = screen.getByText('일일 요약').closest('a')
    expect(link).toHaveAttribute('href', '/summary')
  })

  it('renders categories link', () => {
    render(<HomePage />)
    const link = screen.getByText('카테고리').closest('a')
    expect(link).toHaveAttribute('href', '/categories')
  })

  it('renders daily summary description', () => {
    render(<HomePage />)
    expect(screen.getByText('오늘의 주요 뉴스')).toBeInTheDocument()
  })

  it('renders categories description', () => {
    render(<HomePage />)
    expect(screen.getByText('주제별 뉴스 탐색')).toBeInTheDocument()
  })
})
