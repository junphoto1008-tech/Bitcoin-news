// Utility functions tests
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { cn, formatDate, formatRelativeTime } from '@/lib/utils'

describe('cn utility', () => {
  it('merges class names correctly', () => {
    expect(cn('foo', 'bar')).toBe('foo bar')
  })

  it('handles conditional classes', () => {
    expect(cn('foo', false && 'bar', 'baz')).toBe('foo baz')
  })

  it('handles undefined and null values', () => {
    expect(cn('foo', undefined, null, 'bar')).toBe('foo bar')
  })

  it('merges Tailwind classes correctly', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4')
  })
})

describe('formatDate utility', () => {
  it('returns empty string for null input', () => {
    const result = formatDate(null)
    expect(result).toBe('')
  })

  it('returns a string for date input', () => {
    const result = formatDate('2025-01-15T10:00:00Z')
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  it('returns a string for Date object input', () => {
    const result = formatDate(new Date('2025-01-15T10:00:00Z'))
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })
})

describe('formatRelativeTime utility', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2025-01-15T10:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns "방금 전" for very recent time', () => {
    const result = formatRelativeTime('2025-01-15T09:59:30Z')
    expect(result).toBe('방금 전')
  })

  it('returns "X분 전" for minutes ago', () => {
    const result = formatRelativeTime('2025-01-15T09:55:00Z')
    expect(result).toBe('5분 전')
  })

  it('returns "X시간 전" for hours ago', () => {
    const result = formatRelativeTime('2025-01-15T06:00:00Z')
    expect(result).toBe('4시간 전')
  })

  it('returns "X일 전" for days ago', () => {
    const result = formatRelativeTime('2025-01-13T10:00:00Z')
    expect(result).toBe('2일 전')
  })

  it('returns formatted date string for dates older than 7 days', () => {
    const result = formatRelativeTime('2025-01-01T10:00:00Z')
    // Just verify it returns a string with the date
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
    expect(result).toMatch(/\d{4}/) // Should contain year
  })

  it('returns empty string for null input', () => {
    const result = formatRelativeTime(null)
    expect(result).toBe('')
  })

  it('handles Date object input', () => {
    const result = formatRelativeTime(new Date('2025-01-15T09:55:00Z'))
    expect(result).toBe('5분 전')
  })
})
