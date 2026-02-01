'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { NewsCard } from './news-card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { fetchNewsList, searchNews } from '@/lib/api'
import type { NewsItem } from '@/lib/types'

export function NewsList() {
  const searchParams = useSearchParams()
  const category = searchParams.get('category') as NewsItem['category'] | null
  const coin = searchParams.get('coin')
  const searchQuery = searchParams.get('q')

  const [news, setNews] = useState<NewsItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    async function loadNews() {
      setLoading(true)
      setError(null)
      try {
        const response = await fetchNewsList(page, 20, {
          category: category || undefined,
          coin: coin || undefined,
        })

        let filteredNews = response.data

        // 클라이언트 사이드 검색
        if (searchQuery) {
          filteredNews = searchNews(response.data, searchQuery)
        }

        setNews(filteredNews)
        setTotalPages(response.pagination.totalPages)
        setTotal(response.pagination.total)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load news')
      } finally {
        setLoading(false)
      }
    }

    loadNews()
  }, [page, category, coin, searchQuery])

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">{error}</p>
      </div>
    )
  }

  if (news.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">뉴스가 없습니다.</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          총 {total.toLocaleString()}개의 뉴스
        </p>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {news.map((item) => (
          <NewsCard key={item.id} news={item} />
        ))}
      </div>
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            이전
          </Button>
          <span className="flex items-center px-4 text-sm">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            다음
          </Button>
        </div>
      )}
    </div>
  )
}
