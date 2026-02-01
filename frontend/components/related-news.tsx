'use client'

import Link from 'next/link'
import { Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { NewsItem } from '@/lib/types'

/**
 * Related News Component
 *
 * Displays related article cards with:
 * - Badge, title, meta info
 */
interface RelatedNewsProps {
  news: NewsItem[]
  title?: string
}

export function RelatedNews({ news, title = '관련 뉴스' }: RelatedNewsProps) {
  if (!news || news.length === 0) return null

  const getSentimentBadge = (direction: NewsItem['impact_direction']) => {
    if (!direction) return null

    const badges = {
      bullish: {
        label: '상승',
        className: 'bg-bullish/10 text-bullish border-bullish/20',
      },
      bearish: {
        label: '하락',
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
          'inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border',
          badge.className
        )}
      >
        {badge.label}
      </span>
    )
  }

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

  return (
    <section className="my-12">
      <h3 className="mb-6 text-xl font-bold text-foreground">{title}</h3>

      <div className="space-y-4">
        {news.map((item) => (
          <Link
            key={item.id}
            href={`/news/${item.id}`}
            className="block rounded-lg border bg-card p-4 transition-all hover:border-primary/50 hover:shadow-md"
          >
            {/* Badge and Time */}
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {item.category && (
                  <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-primary/10 text-primary">
                    {item.category === 'market' && '시장'}
                    {item.category === 'regulation' && '규제'}
                    {item.category === 'technology' && '기술'}
                    {item.category === 'defi' && 'DeFi'}
                    {item.category === 'exchange' && '거래소'}
                    {item.category === 'nft' && 'NFT'}
                    {item.category === 'security' && '보안'}
                  </span>
                )}
                {getSentimentBadge(item.impact_direction)}
              </div>

              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                {formatTime(item.published_at)}
              </span>
            </div>

            {/* Title */}
            <h4 className="mb-2 font-semibold leading-snug text-foreground line-clamp-2">
              {item.title}
            </h4>

            {/* Summary */}
            <p className="text-sm leading-relaxed text-muted-foreground line-clamp-2">
              {item.summary || item.content?.substring(0, 150)}
            </p>
          </Link>
        ))}
      </div>
    </section>
  )
}
