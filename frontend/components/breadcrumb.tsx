'use client'

import Link from 'next/link'
import { ArrowLeft, ChevronRight } from 'lucide-react'

/**
 * Breadcrumb Component
 *
 * Navigation breadcrumb with:
 * - Back button with arrow
 * - Navigation path: 홈 / 뉴스 / 현재 기사
 * - Current page highlighted in #F7931A
 */
interface BreadcrumbProps {
  currentTitle?: string
  onBack?: () => void
}

export function Breadcrumb({ currentTitle = '현재 기사', onBack }: BreadcrumbProps) {
  return (
    <nav className="mb-6" aria-label="breadcrumb">
      {/* Back Button */}
      <div className="mb-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>뒤로 가기</span>
        </button>
      </div>

      {/* Breadcrumb Path */}
      <ol className="flex items-center gap-2 text-sm">
        <li>
          <Link
            href="/"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            홈
          </Link>
        </li>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
        <li>
          <Link
            href="/"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            뉴스
          </Link>
        </li>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
        <li>
          <span className="font-medium text-primary">{currentTitle}</span>
        </li>
      </ol>
    </nav>
  )
}
