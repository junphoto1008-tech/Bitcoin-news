import { notFound } from 'next/navigation'
import Link from 'next/link'
import { fetchNewsItem } from '@/lib/api'
import type { NewsItem } from '@/lib/types'
import { Breadcrumb } from '@/components/breadcrumb'
import { ArticleHeader } from '@/components/article-header'
import { AISummary } from '@/components/ai-summary'
import { RelatedCoins } from '@/components/related-coins'
import { ArticleContent } from '@/components/article-content'
import { RelatedNews } from '@/components/related-news'
import { ShareSection } from '@/components/share-section'
import { CommentsSection, type Comment } from '@/components/comments-section'

interface NewsPageProps {
  params: Promise<{ id: string }>
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: NewsPageProps) {
  const { id } = await params
  try {
    const news = await fetchNewsItem(id)
    return {
      title: `${news.title} | 비트코인 뉴스`,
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

// Mock related news data
function getMockRelatedNews(currentNews: NewsItem): NewsItem[] {
  const mockRelated: Omit<NewsItem, 'id' | 'collected_at' | 'created_at'>[] = [
    {
      title: '비트코인 ETF 자금 유입 가속화... 시장 전망 밝아',
      content: '미국 현물 비트코인 ETF로의 자금 유입이 가속화되고 있습니다. 최근 일주일간 수십억 달러가 유입되며...',
      summary: '미국 현물 비트코인 ETF로의 자금 유입이 가속화되고 있습니다.',
      source: 'CoinDesk',
      original_url: 'https://example.com/news/2',
      published_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      posted_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      category: 'market',
      impact_direction: 'bullish',
      impact_strength: 'high',
      impact_reasoning: 'ETF 자금 유입으로 인한 상승 압력',
      related_coins: ['BTC', 'ETH'],
    },
    {
      title: '이더리움 레이어2 솔루션 경쟁 심화',
      content: '아비트럼, 옵티미즘, 베이스 등 이더리움 레이어2 솔루션 간 경쟁이 심화되고 있습니다...',
      summary: '이더리움 레이어2 솔루션 간 경쟁이 심화되고 있습니다.',
      source: 'Decrypt',
      original_url: 'https://example.com/news/3',
      published_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      posted_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      category: 'technology',
      impact_direction: 'neutral',
      impact_strength: 'medium',
      impact_reasoning: '기술적 진화로 인한 중립적 영향',
      related_coins: ['ETH'],
    },
    {
      title: '미국 규제 당국, 스테이블코인 감독 강화 방침',
      content: '미국 규제 당국이 스테이블코인 발행사에 대한 감독을 강화하겠다고 발표했습니다...',
      summary: '미국 규제 당국이 스테이블코인 발행사에 대한 감독을 강화하겠다고 발표했습니다.',
      source: 'Bloomberg',
      original_url: 'https://example.com/news/4',
      published_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      posted_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      category: 'regulation',
      impact_direction: 'bearish',
      impact_strength: 'medium',
      impact_reasoning: '규제 강화로 인한 단기적 부정적 영향',
      related_coins: ['USDT', 'USDC'],
    },
  ]

  return mockRelated.map((item, index) => ({
    ...item,
    id: `related-${index}`,
    collected_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  }))
}

// Mock comments data
function getMockComments(): Comment[] {
  return [
    {
      id: '1',
      author: '비트코인 불러',
      content: '정말 유용한 정보네요! 잘 보고 갑니다.',
      createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    },
    {
      id: '2',
      author: '암호화폐 투자자',
      content: '이번 뉴스로 인해 시장이 어떻게 반응할지 기대되네요.',
      createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    },
  ]
}

export default async function NewsPage({ params }: NewsPageProps) {
  const { id } = await params

  try {
    const news = await fetchNewsItem(id)
    const relatedNews = getMockRelatedNews(news)
    const comments = getMockComments()

    return (
      <div className="container py-8">
        {/* Main Article */}
        <article className="mx-auto max-w-3xl">
          {/* Breadcrumb */}
          <Breadcrumb
            currentTitle={news.title.length > 30 ? news.title.slice(0, 30) + '...' : news.title}
            onBack={() => window.history.back()}
          />

          {/* Article Header */}
          <ArticleHeader news={news} />

          {/* Related Coins */}
          {news.related_coins && news.related_coins.length > 0 && (
            <RelatedCoins coins={news.related_coins} />
          )}

          {/* AI Summary */}
          <AISummary summary={news.summary} />

          {/* Impact Reasoning */}
          {news.impact_reasoning && (
            <div className="my-8 rounded-xl border bg-card p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
                <svg
                  className="h-5 w-5 text-primary"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
                시장 영향 분석
              </h3>
              <p className="leading-[1.8] text-muted-foreground">
                {news.impact_reasoning}
              </p>
            </div>
          )}

          {/* Article Content */}
          <ArticleContent content={news.content} />

          {/* Share Section */}
          <ShareSection title={news.title} />

          {/* Original Link */}
          {news.original_url && (
            <div className="my-8 border-t border-border pt-6">
              <a
                href={news.original_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                원문 보기
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                  />
                </svg>
              </a>
            </div>
          )}
        </article>

        {/* Related News */}
        <div className="mx-auto max-w-3xl">
          <RelatedNews news={relatedNews} />
        </div>

        {/* Comments Section */}
        <div className="mx-auto max-w-3xl">
          <CommentsSection comments={comments} />
        </div>
      </div>
    )
  } catch (error) {
    if (error instanceof Error && 'status' in error && (error as any).status === 404) {
      notFound()
    }
    throw error
  }
}
