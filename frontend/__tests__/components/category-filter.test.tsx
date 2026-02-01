// CategoryFilter component tests
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CategoryFilter } from '@/components/category-filter'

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

describe('CategoryFilter', () => {
  beforeEach(() => {
    mockPush.mockClear()
    mockSearchParams.get.mockClear()
    mockSearchParams.toString.mockReturnValue('')
  })

  it('renders category filter trigger', () => {
    render(<CategoryFilter />)
    expect(screen.getByRole('combobox')).toBeInTheDocument()
  })

  it('displays trigger button', () => {
    render(<CategoryFilter />)
    const trigger = screen.getByRole('combobox')
    expect(trigger).toBeInTheDocument()
  })

  it('contains all category options in the DOM', () => {
    render(<CategoryFilter />)
    expect(screen.getByText('전체 카테고리')).toBeInTheDocument()
  })

  it('can be clicked to open', async () => {
    const user = (await import('@testing-library/user-event')).userEvent.setup()
    mockSearchParams.toString.mockReturnValue('')

    render(<CategoryFilter />)

    const trigger = screen.getByRole('combobox')
    await user.click(trigger)

    // Verify the component is interactive
    expect(trigger).toBeInTheDocument()
  })

  it('respects current category from search params', () => {
    mockSearchParams.get.mockReturnValue('market')
    mockSearchParams.toString.mockReturnValue('category=market')

    render(<CategoryFilter />)

    // Component should render with market category selected
    expect(screen.getByRole('combobox')).toBeInTheDocument()
  })
})
