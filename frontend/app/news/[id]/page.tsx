import { notFound } from 'next/navigation'
import { ArrowLeft, Calendar, ExternalLink, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { fetchNewsItem } from '@/lib/api'
import {
  CATEGORY_LABELS,
  IMPACT_DIRECTION_LABELS,
  IMPACT_STRENGTH_LABELS,
  IMPACT_DIRECTION_COLORS,
  formatDate,
} from '@/lib/utils'

interface NewsPageProps {
  params: Promise<{ id: string }>
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: NewsPageProps) {
  const { id } = await params
  try {
    const news = await fetchNewsItem(id)
    return {
      title: `${news.title} | Crypto News Hub`,
      description: news.summary || news.content?.substring(0, 160) || '',
      openGraph: {
        title: news.title,
        description: news.summary || news.content?.substring(0, 160) || '',
        type: 'article',
        publishedTime: news.published_at,
      },
    }
  } catch {
    return {
      title: 'News Not Found',
    }
  }
}

export default async function NewsPage({ params }: NewsPageProps) {
  const { id } = await params

  try {
    const news = await fetchNewsItem(id)

    return (
      <div className="container py-8">
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              목록으로
            </Button>
          </Link>
        </div>

        <article className="mx-auto max-w-3xl">
          <header className="mb-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium">{news.source}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {formatDate(news.published_at)}
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              {news.title}
            </h1>

            <div className="flex flex-wrap gap-2">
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
              {news.impact_strength && (
                <Badge variant="outline">
                  영향력: {IMPACT_STRENGTH_LABELS[news.impact_strength]}
                </Badge>
              )}
              {news.related_coins && news.related_coins.length > 0 && (
                <Badge variant="outline" className="flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  {news.related_coins.join(', ')}
                </Badge>
              )}
            </div>
          </header>

          {news.summary && (
            <Card className="mb-6 border-primary/20 bg-primary/5">
              <CardHeader>
                <h3 className="text-sm font-semibold text-primary">
                  요약
                </h3>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{news.summary}</p>
              </CardContent>
            </Card>
          )}

          {news.impact_reasoning && (
            <Card className="mb-6">
              <CardHeader>
                <h3 className="text-sm font-semibold">시장 영향 분석</h3>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">
                  {news.impact_reasoning}
                </p>
              </CardContent>
            </Card>
          )}

          <div className="prose prose-slate dark:prose-invert max-w-none">
            <p className="whitespace-pre-wrap">{news.content || '내용 없음'}</p>
          </div>

          {news.original_url && (
            <div className="mt-8 border-t pt-6">
              <a
                href={news.original_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
              >
                원문 보기
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          )}
        </article>
      </div>
    )
  } catch (error) {
    if (error instanceof Error && 'status' in error && (error as any).status === 404) {
      notFound()
    }
    throw error
  }
}
