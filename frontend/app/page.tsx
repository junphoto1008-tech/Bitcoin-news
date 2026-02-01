import { NewsList } from '@/components/news-list'
import { SearchBar } from '@/components/search-bar'
import { CategoryFilter } from '@/components/category-filter'
import { ThemeToggle } from '@/components/theme-toggle'
import { TrendingUp, Zap } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  return (
    <div className="container py-8">
      {/* 헤더 섹션 */}
      <div className="mb-8 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">비트코인 뉴스</h1>
            <p className="text-muted-foreground">
              최신 암호화폐 뉴스와 시장 동향을 한눈에
            </p>
          </div>
          <ThemeToggle />
        </div>

        {/* 검색 및 필터 */}
        <div className="flex flex-col gap-4 md:flex-row">
          <SearchBar />
          <CategoryFilter />
        </div>
      </div>

      {/* 빠른 링크 */}
      <div className="mb-8 flex gap-4">
        <a
          href="/summary"
          className="flex items-center gap-2 rounded-lg border bg-card p-4 text-sm transition-colors hover:bg-accent"
        >
          <Zap className="h-5 w-5 text-yellow-500" />
          <div>
            <p className="font-medium">일일 요약</p>
            <p className="text-muted-foreground">오늘의 주요 뉴스</p>
          </div>
        </a>
        <a
          href="/categories"
          className="flex items-center gap-2 rounded-lg border bg-card p-4 text-sm transition-colors hover:bg-accent"
        >
          <TrendingUp className="h-5 w-5 text-blue-500" />
          <div>
            <p className="font-medium">카테고리</p>
            <p className="text-muted-foreground">주제별 뉴스 탐색</p>
          </div>
        </a>
      </div>

      {/* 뉴스 목록 */}
      <NewsList />
    </div>
  )
}
