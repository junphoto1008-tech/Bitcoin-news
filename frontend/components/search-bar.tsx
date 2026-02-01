'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Search Bar Component
 *
 * Bitcoin-themed search bar with:
 * - Search icon
 * - Placeholder text
 * - Focus state with Bitcoin orange ring
 */
export function SearchBar() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [isFocused, setIsFocused] = useState(false)

  // 검색어 입력 후 Enter 키로 검색
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && query.trim()) {
        const params = new URLSearchParams(searchParams.toString())
        params.set('q', query.trim())
        params.delete('page')
        router.push(`/?${params.toString()}`)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [query, searchParams, router])

  const handleSearch = () => {
    if (query.trim()) {
      const params = new URLSearchParams(searchParams.toString())
      params.set('q', query.trim())
      params.delete('page')
      router.push(`/?${params.toString()}`)
    }
  }

  const clearSearch = () => {
    setQuery('')
    const params = new URLSearchParams(searchParams.toString())
    params.delete('q')
    params.delete('page')
    router.push(`/?${params.toString()}`)
  }

  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg border bg-input px-4 py-2.5 transition-all duration-200',
        'focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20',
        isFocused && 'border-primary'
      )}
    >
      <Search className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
      <input
        type="search"
        placeholder="뉴스 검색..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            handleSearch()
          }
        }}
        className="flex-1 border-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
      />
      {query && (
        <button
          type="button"
          onClick={clearSearch}
          className="text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          취소
        </button>
      )}
    </div>
  )
}
