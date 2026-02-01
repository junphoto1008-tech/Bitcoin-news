import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * 병합된 Tailwind CSS 클래스 생성
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * API 베이스 URL
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

/**
 * API 엔드포인트
 */
export const API_ENDPOINTS = {
  news: {
    list: '/api/news',
    byId: (id: string) => `/api/news/${id}`,
    summary: '/api/news/summary',
  },
} as const

/**
 * 뉴스 카테고리 라벨
 */
export const CATEGORY_LABELS: Record<string, string> = {
  market: '시장 동향',
  exchange: '거래소',
  regulation: '규제',
  defi: 'DeFi',
  nft: 'NFT',
  technology: '기술',
  security: '보안',
}

/**
 * 영향력 방향 라벨
 */
export const IMPACT_DIRECTION_LABELS: Record<string, string> = {
  bullish: '상승',
  bearish: '하락',
  neutral: '중립',
}

/**
 * 영향력 강도 라벨
 */
export const IMPACT_STRENGTH_LABELS: Record<string, string> = {
  high: '강함',
  medium: '보통',
  low: '약함',
}

/**
 * 영향력 방향별 색상
 */
export const IMPACT_DIRECTION_COLORS: Record<string, string> = {
  bullish: 'text-green-600 dark:text-green-400',
  bearish: 'text-red-600 dark:text-red-400',
  neutral: 'text-gray-600 dark:text-gray-400',
}

/**
 * 날짜 포맷팅
 */
export function formatDate(date: string | Date | null, locale = 'ko-KR'): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

/**
 * 상대 시간 포맷팅
 */
export function formatRelativeTime(date: string | Date | null, locale = 'ko-KR'): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return '방금 전'
  if (diffMins < 60) return `${diffMins}분 전`
  if (diffHours < 24) return `${diffHours}시간 전`
  if (diffDays < 7) return `${diffDays}일 전`
  return formatDate(d, locale)
}
