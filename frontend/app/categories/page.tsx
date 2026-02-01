import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Link } from '@/components/ui/link'
import { CATEGORY_LABELS } from '@/lib/utils'
import { TrendingUp, Building, Scale, Coins, Image, Cpu, Shield } from 'lucide-react'

const categoryIcons: Record<string, React.ElementType> = {
  market: TrendingUp,
  exchange: Building,
  regulation: Scale,
  defi: Coins,
  nft: Image,
  technology: Cpu,
  security: Shield,
}

const categoryDescriptions: Record<string, string> = {
  market: '시장 동향, 가격 분석, 거래량 등 전반적인 시장 정보',
  exchange: '거래소 뉴스, 상장 정보, 거래소 관련 이슈',
  regulation: '규제 뉴스, 정책 변경, 법률 관련 정보',
  defi: '탈중앙화 금융, DeFi 프로토콜 관련 뉴스',
  nft: 'NFT, 디지털 collectibles 관련 정보',
  technology: '기술 업데이트, 하드포크, 네트워크 개선',
  security: '해킹, 보안 이슈, 익스플로잇 관련 뉴스',
}

export default function CategoriesPage() {
  return (
    <div className="container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">카테고리</h1>
        <p className="mt-2 text-muted-foreground">
          주제별로 뉴스를 찾아보세요
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
          const Icon = categoryIcons[key] || TrendingUp
          return (
            <Link
              key={key}
              href={`/?category=${key}`}
              className="group"
            >
              <Card className="h-full transition-all hover:shadow-lg hover:border-primary">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 group-hover:bg-primary/20">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>{label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {categoryDescriptions[key]}
                  </p>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
