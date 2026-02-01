'use client'

import { Calendar, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { NewsItem } from '@/lib/types'

/**
 * Article Header Component
 *
 * Displays:
 * - Category badge (#F7931A)
 * - Title: 48px, bold, letter spacing -1
 * - Meta info: date, source, author
 * - Impact badge: Bullish (green), Bearish (red)
 */
interface ArticleHeaderProps {
  news: NewsItem
}

export function ArticleHeader({ news }: ArticleHeaderProps) {
  const getCategoryLabel = (category: NewsItem['category']) => {
    if (!category) return null
    const labels: Record<string, string> = {
      market: '시장',
      regulation: '규제',
      defi: 'DeFi',
      technology: '기술',
      security: '보안',
      exchange: '거래소',
      nft: 'NFT',
    }
    return labels[category] || category
  }

  const getImpactBadge = () => {
    if (!news.impact_direction) return null

    const badges = {
      bullish: {
        label: '상승',
        className: 'bg-bullish/10 text-bullish border-bullish/30',
      },
      bearish: {
        label: '하락',
        className: 'bg-bearish/10 text-bearish border-bearish/30',
      },
      neutral: {
        label: '중립',
        className: 'bg-muted text-muted-foreground border-border',
      },
    }

    const badge = badges[news.impact_direction]
    return (
      <span
        className={cn(
          'inline-flex items-center px-3 py-1.5 text-sm font-semibold rounded-full border',
          badge.className
        )}
      >
        {badge.label}
      </span>
    )
  }

  return (
    <header className="space-y-6">
      {/* Category Badge and Impact Badge */}
      <div className="flex flex-wrap items-center gap-3">
        {news.category && (
          <span className="inline-flex items-center px-3 py-1.5 text-sm font-semibold rounded-full bg-primary text-primary-foreground">
            {getCategoryLabel(news.category)}
          </span>
        )}
        {getImpactBadge()}
      </div>

      {/* Title */}
      <h1 className="text-4xl font-bold leading-tight tracking-tighter md:text-5xl lg:text-6xl">
        {news.title}
      </h1>

      {/* Meta Info */}
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        {/* Source */}
        <span className="font-medium text-foreground">{news.source}</span>

        {/* Separator */}
        <span className="text-border">•</span>

        {/* Date */}
        {news.published_at && (
          <span className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            <time dateTime={news.published_at}>
              {new Date(news.published_at).toLocaleDateString('ko-KR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </time>
          </span>
        )}

        {/* Author (if available) */}
        {news.posted_at && (
          <>
            <span className="text-border">•</span>
            <span className="flex items-center gap-1.5">
              <User className="h-4 w-4" />
              <span>기자</span>
            </span>
          </>
        )}
      </div>
    </header>
  )
}
