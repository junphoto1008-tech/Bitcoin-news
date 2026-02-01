import { API_BASE_URL, API_ENDPOINTS } from './utils'
import type {
  NewsItem,
  NewsListResponse,
  NewsFilter,
  NewsSummary,
} from './types'

/**
 * API 응답 에러
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/**
 * 뉴스 목록 조회
 */
export async function fetchNewsList(
  page = 1,
  limit = 20,
  filters?: NewsFilter
): Promise<NewsListResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })

  if (filters?.coin) params.set('coin', filters.coin)
  if (filters?.category) params.set('category', filters.category)
  if (filters?.startDate) params.set('startDate', filters.startDate)
  if (filters?.endDate) params.set('endDate', filters.endDate)

  const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.news.list}?${params}`)

  if (!response.ok) {
    throw new ApiError(response.status, '뉴스 목록을 가져오는데 실패했습니다.')
  }

  return response.json()
}

/**
 * 뉴스 상세 조회
 */
export async function fetchNewsItem(id: string): Promise<NewsItem> {
  const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.news.byId(id)}`)

  if (!response.ok) {
    if (response.status === 404) {
      throw new ApiError(404, '뉴스를 찾을 수 없습니다.')
    }
    throw new ApiError(response.status, '뉴스를 가져오는데 실패했습니다.')
  }

  return response.json()
}

/**
 * 뉴스 요약 조회
 */
export async function fetchNewsSummary(period: 'daily' | 'weekly' = 'daily'): Promise<NewsSummary> {
  const response = await fetch(
    `${API_BASE_URL}${API_ENDPOINTS.news.summary}?period=${period}`
  )

  if (!response.ok) {
    throw new ApiError(response.status, '뉴스 요약을 가져오는데 실패했습니다.')
  }

  return response.json()
}

/**
 * 뉴스 검색 (클라이언트 사이드 필터링)
 */
export function searchNews(news: NewsItem[], query: string): NewsItem[] {
  const lowerQuery = query.toLowerCase().trim()
  if (!lowerQuery) return news

  return news.filter(
    (item) =>
      item.title.toLowerCase().includes(lowerQuery) ||
      item.summary?.toLowerCase().includes(lowerQuery) ||
      item.content?.toLowerCase().includes(lowerQuery) ||
      item.related_coins?.some((coin) => coin.toLowerCase().includes(lowerQuery))
  )
}
