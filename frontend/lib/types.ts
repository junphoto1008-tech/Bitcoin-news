/**
 * 뉴스 카테고리
 */
export type NewsCategory =
  | 'market'
  | 'exchange'
  | 'regulation'
  | 'defi'
  | 'nft'
  | 'technology'
  | 'security'

/**
 * 영향력 방향
 */
export type ImpactDirection = 'bullish' | 'bearish' | 'neutral'

/**
 * 영향력 강도
 */
export type ImpactStrength = 'high' | 'medium' | 'low'

/**
 * 뉴스 아이템
 */
export interface NewsItem {
  id: string
  title: string
  content: string | null
  summary: string | null
  source: string
  original_url: string | null
  published_at: string | null
  collected_at: string
  posted_at: string | null
  created_at: string
  category: NewsCategory | null
  impact_direction: ImpactDirection | null
  impact_strength: ImpactStrength | null
  impact_reasoning: string | null
  related_coins: string[] | null
}

/**
 * 페이지네이션 정보
 */
export interface Pagination {
  total: number
  page: number
  limit: number
  totalPages: number
}

/**
 * 뉴스 목록 응답
 */
export interface NewsListResponse {
  data: NewsItem[]
  pagination: Pagination
}

/**
 * 뉴스 필터
 */
export interface NewsFilter {
  coin?: string
  category?: NewsCategory
  startDate?: string
  endDate?: string
}

/**
 * 뉴스 요약 통계
 */
export interface NewsSummary {
  period: string
  startDate: Date
  endDate: Date
  topNews: NewsItem[]
  marketImpact: {
    bullish: number
    bearish: number
    neutral: number
  }
  topCoins: Array<{ coin: string; count: number }>
}
