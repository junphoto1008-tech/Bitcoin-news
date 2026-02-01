'use client'

import Link from 'next/link'
import { ArrowRight, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

/**
 * Hero Section Props
 */
interface HeroSectionProps {
  featuredNews?: {
    id: string
    title: string
    summary: string
    source: string
    published_at: string | null
    category: string
  }
}

/**
 * Hero Section Component
 *
 * Featured news section with:
 * - "오늘의 주요 뉴스" badge
 * - Large headline
 * - Summary text
 * - Meta info (time, source, category)
 * - CTA buttons
 */
export function HeroSection({ featuredNews }: HeroSectionProps) {
  // Default mock data if no featured news provided
  const news = featuredNews || {
    id: 'featured-1',
    title: '비트코인, 10만 달러 돌파 임박... 시장 전문가들의 전망',
    summary:
      '비트코인이 역사적인 10만 달러 마돌에 근접하고 있습니다. 주요 기관 투자자들의 지속적인 매수와 ETF 자금 유입이 상승을 견인하고 있습니다.',
    source: 'CoinDesk',
    published_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    category: 'market',
  }

  const formatTime = (dateString: string | null) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const now = new Date()
    const diff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
    return `${diff}시간 전`
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-background p-8 md:p-12">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(247,147,26,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(247,147,26,0.03)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_50%,black,transparent)]" />

      <div className="relative z-10">
        {/* Badge */}
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-white"></span>
          </span>
          오늘의 주요 뉴스
        </div>

        {/* Title */}
        <h2 className="mb-4 text-4xl font-bold leading-tight tracking-tight md:text-5xl lg:text-6xl">
          {news.title}
        </h2>

        {/* Summary */}
        <p className="mb-6 max-w-3xl text-lg leading-relaxed text-muted-foreground md:text-xl">
          {news.summary}
        </p>

        {/* Meta Info */}
        <div className="mb-8 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{news.source}</span>
          <span className="text-border">•</span>
          <span>{formatTime(news.published_at)}</span>
          <span className="text-border">•</span>
          <span className="rounded-md bg-muted px-2 py-1">
            {news.category === 'market' && '시장동향'}
            {news.category === 'regulation' && '규제'}
            {news.category === 'technology' && '기술'}
            {news.category === 'defi' && 'DeFi'}
          </span>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-wrap gap-3">
          <Button
            asChild
            size="lg"
            className="bg-primary hover:bg-primary/90 text-white font-semibold"
          >
            <Link href={`/news/${news.id}`}>
              자세히 보기
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" className="font-semibold">
            <Share2 className="mr-2 h-4 w-4" />
            공유하기
          </Button>
        </div>
      </div>
    </section>
  )
}
