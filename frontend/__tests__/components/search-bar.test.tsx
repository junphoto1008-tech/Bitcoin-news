// SearchBar component tests
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchBar } from '@/components/search-bar'

// Mock lucide-react
vi.mock('lucide-react', () => ({
  Search: () => <div data-testid="search-icon" />,
}))

const mockPush = vi.fn()
const mockSearchParams = {
  get: vi.fn(() => null),
  toString: vi.fn(() => ''),
}

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useSearchParams: () => mockSearchParams,
}))

describe('SearchBar', () => {
  beforeEach(() => {
    mockPush.mockClear()
    mockSearchParams.get.mockClear()
    mockSearchParams.toString.mockReturnValue('')
  })

  it('renders search input and button', () => {
    render(<SearchBar />)
    expect(screen.getByPlaceholderText('뉴스 검색...')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '검색' })).toBeInTheDocument()
  })

  it('displays search icon', () => {
    render(<SearchBar />)
    expect(screen.getByTestId('search-icon')).toBeInTheDocument()
  })

  it('initializes input with query from search params', () => {
    mockSearchParams.get.mockReturnValue('bitcoin')
    render(<SearchBar />)
    const input = screen.getByPlaceholderText('뉴스 검색...') as HTMLInputElement
    expect(input.value).toBe('bitcoin')
  })

  it('updates input value on change', async () => {
    const user = userEvent.setup()
    render(<SearchBar />)

    const input = screen.getByPlaceholderText('뉴스 검색...')
    await user.clear(input)
    await user.type(input, 'bitcoin')

    expect(input).toHaveValue('bitcoin')
  })

  it('navigates with query parameter on form submit', async () => {
    const user = userEvent.setup()
    mockSearchParams.toString.mockReturnValue('')

    render(<SearchBar />)

    const input = screen.getByPlaceholderText('뉴스 검색...')
    await user.clear(input)
    await user.type(input, 'ethereum')

    const button = screen.getByRole('button', { name: '검색' })
    await user.click(button)

    expect(mockPush).toHaveBeenCalledWith('/?q=ethereum')
  })

  it('handles form submit correctly', async () => {
    const user = userEvent.setup()
    mockSearchParams.toString.mockReturnValue('')

    render(<SearchBar />)

    const input = screen.getByPlaceholderText('뉴스 검색...')
    await user.clear(input)
    await user.type(input, 'bitcoin{Enter}')

    expect(mockPush).toHaveBeenCalledWith('/?q=bitcoin')
  })
})
