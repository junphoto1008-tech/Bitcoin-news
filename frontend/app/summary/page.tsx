import { fetchNewsSummary } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { TrendingUp, TrendingDown, Minus, Calendar } from 'lucide-react'
import Link from 'next/link'
import { NewsCard } from '@/components/news-card'
import { formatRelativeTime } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function SummaryPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: 'daily' | 'weekly' }>
}) {
  const params = await searchParams
  const period = params.period || 'daily'

  const summary = await fetchNewsSummary(period)

  const impactStats = [
    { label: '상승', value: summary.marketImpact.bullish, color: 'text-green-600', icon: TrendingUp },
    { label: '하락', value: summary.marketImpact.bearish, color: 'text-red-600', icon: TrendingDown },
    { label: '중립', value: summary.marketImpact.neutral, color: 'text-gray-600', icon: Minus },
  ]

  return (
    <div className="container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          {period === 'daily' ? '일일' : '주간'} 뉴스 요약
        </h1>
        <p className="mt-2 text-muted-foreground">
          <Calendar className="mr-2 inline h-4 w-4" />
          {new Date(summary.startDate).toLocaleDateString('ko-KR')} -{' '}
          {new Date(summary.endDate).toLocaleDateString('ko-KR')}
        </p>
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-3">
        {impactStats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </CardTitle>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${stat.color}`}>
                  {stat.value}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="mb-8">
        <h2 className="mb-4 text-xl font-semibold">가장 많이 언급된 코인</h2>
        <div className="flex flex-wrap gap-2">
          {summary.topCoins.map((item, index) => (
            <Link key={item.coin} href={`/?coin=${item.coin}`}>
              <Badge variant="outline" className="px-3 py-1">
                <span className="mr-2 text-muted-foreground">#{index + 1}</span>
                {item.coin} ({item.count})
              </Badge>
            </Link>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-xl font-semibold">주요 뉴스</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {summary.topNews.map((news) => (
            <NewsCard key={news.id} news={news} />
          ))}
        </div>
      </div>

      <div className="mt-8 flex justify-center gap-4">
        <Link href="/summary?period=daily">
          <Badge variant={period === 'daily' ? 'default' : 'outline'}>
            일일 요약
          </Badge>
        </Link>
        <Link href="/summary?period=weekly">
          <Badge variant={period === 'weekly' ? 'default' : 'outline'}>
            주간 요약
          </Badge>
        </Link>
      </div>
    </div>
  )
}
