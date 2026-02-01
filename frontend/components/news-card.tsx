'use client'

import Link from 'next/link'
import { Calendar, ExternalLink, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { NewsItem } from '@/lib/types'

/**
 * News Card Component
 *
 * Bitcoin-themed news card with:
 * - Sentiment badge (Bullish/Bearish/Neutral)
 * - Title with letter spacing
 * - Summary with 1.7 line height
 * - Footer with time, source, coin tags
 * - Hover effects
 */
export function NewsCard({ news }: { news: NewsItem }) {
  const formatTime = (dateString: string | null) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const now = new Date()
    const diff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
    if (diff < 1) return '방금 전'
    if (diff < 24) return `${diff}시간 전`
    const days = Math.floor(diff / 24)
    return `${days}일 전`
  }

  const getSentimentBadge = (direction: NewsItem['impact_direction']) => {
    if (!direction) return null

    const badges = {
      bullish: {
        label: '긍정적',
        className: 'bg-bullish/10 text-bullish border-bullish/20',
      },
      bearish: {
        label: '부정적',
        className: 'bg-bearish/10 text-bearish border-bearish/20',
      },
      neutral: {
        label: '중립',
        className: 'bg-muted text-muted-foreground border-border',
      },
    }

    const badge = badges[direction]
    return (
      <span
        className={cn(
          'inline-flex items-center px-3 py-1 text-xs font-medium rounded-full border',
          badge.className
        )}
      >
        {badge.label}
      </span>
    )
  }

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

  return (
    <article className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-all duration-200 hover:-translate-y-1 hover:border-border/80 hover:shadow-lg">
      {/* Header with Meta and Title */}
      <div className="mb-3">
        {/* Meta Info */}
        <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{news.source}</span>
          <span className="text-border">•</span>
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatTime(news.published_at)}
          </span>
        </div>

        {/* Title */}
        <Link
          href={`/news/${news.id}`}
          className="line-clamp-2 text-lg font-semibold leading-snug tracking-tight text-foreground transition-colors hover:text-primary"
        >
          {news.title}
        </Link>
      </div>

      {/* Summary */}
      <p className="mb-4 flex-1 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
        {news.summary || news.content?.substring(0, 200) || '내용 없음'}
      </p>

      {/* Footer with Badges and External Link */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {/* Category Badge */}
          {news.category && (
            <span className="inline-flex items-center px-3 py-1 text-xs font-medium rounded-full border bg-accent text-secondary-foreground">
              {getCategoryLabel(news.category)}
            </span>
          )}

          {/* Sentiment Badge */}
          {getSentimentBadge(news.impact_direction)}

          {/* Coin Tags */}
          {news.related_coins && news.related_coins.length > 0 && (
            <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full border border-border text-muted-foreground">
              <TrendingUp className="h-3 w-3" />
              {news.related_coins[0]}
              {news.related_coins.length > 1 && `+${news.related_coins.length - 1}`}
            </span>
          )}
        </div>

        {/* External Link */}
        {news.original_url && (
          <a
            href={news.original_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-primary"
            aria-label="원문 보기"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </div>
    </article>
  )
}
