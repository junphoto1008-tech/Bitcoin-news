'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'

/**
 * Category Filter Component
 *
 * Button-based category filter matching the design:
 * - Active: Bitcoin orange background
 * - Inactive: Dark background with border
 */
export function CategoryFilter() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentCategory = searchParams.get('category') || 'all'

  const categories = [
    { value: 'all', label: '전체' },
    { value: 'market', label: '시장동향' },
    { value: 'regulation', label: '규제' },
    { value: 'defi', label: 'DeFi' },
    { value: 'technology', label: '기술' },
  ]

  const handleCategoryChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value && value !== 'all') {
      params.set('category', value)
    } else {
      params.delete('category')
    }
    params.delete('page')
    router.push(`/?${params.toString()}`)
  }

  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((category) => (
        <button
          key={category.value}
          onClick={() => handleCategoryChange(category.value)}
          className={cn(
            'px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200',
            'border hover:translate-y-[-2px] hover:shadow-md',
            currentCategory === category.value
              ? 'bg-primary border-primary text-white shadow-md'
              : 'bg-card border-border text-muted-foreground hover:border-primary/50 hover:text-foreground hover:bg-accent'
          )}
        >
          {category.label}
        </button>
      ))}
    </div>
  )
}
