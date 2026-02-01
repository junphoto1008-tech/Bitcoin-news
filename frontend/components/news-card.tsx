'use client'

import Link from 'next/link'
import { Calendar, ExternalLink, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  CATEGORY_LABELS,
  IMPACT_DIRECTION_LABELS,
  IMPACT_DIRECTION_COLORS,
  formatRelativeTime,
} from '@/lib/utils'
import type { NewsItem } from '@/lib/types'

interface NewsCardProps {
  news: NewsItem
}

export function NewsCard({ news }: NewsCardProps) {
  return (
    <Card className="h-full transition-all hover:shadow-lg">
      <CardHeader className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="font-medium">{news.source}</span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatRelativeTime(news.published_at)}
          </span>
        </div>
        <Link
          href={`/news/${news.id}`}
          className="line-clamp-2 text-lg font-semibold hover:text-primary transition-colors"
        >
          {news.title}
        </Link>
      </CardHeader>
      <CardContent className="flex-1">
        <p className="line-clamp-3 text-sm text-muted-foreground">
          {news.summary || news.content?.substring(0, 200) || '내용 없음'}
        </p>
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {news.category && (
            <Badge variant="secondary">{CATEGORY_LABELS[news.category]}</Badge>
          )}
          {news.impact_direction && (
            <Badge
              variant={news.impact_direction as any}
              className={IMPACT_DIRECTION_COLORS[news.impact_direction]}
            >
              {IMPACT_DIRECTION_LABELS[news.impact_direction]}
            </Badge>
          )}
          {news.related_coins && news.related_coins.length > 0 && (
            <Badge variant="outline" className="flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              {news.related_coins[0]}
              {news.related_coins.length > 1 && `+${news.related_coins.length - 1}`}
            </Badge>
          )}
        </div>
        {news.original_url && (
          <a
            href={news.original_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-muted-foreground hover:text-primary"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </CardFooter>
    </Card>
  )
}
