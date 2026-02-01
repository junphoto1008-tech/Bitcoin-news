/**
 * Quick Links Component
 *
 * Quick access cards with:
 * - Daily summary link
 * - Categories link
 * - Icon, title, and description
 * - Hover effects
 */
import Link from 'next/link'
import { Zap, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

interface QuickLinkProps {
  href: string
  icon: React.ReactNode
  iconBg: string
  iconColor: string
  title: string
  description: string
}

function QuickLink({ href, icon, iconBg, iconColor, title, description }: QuickLinkProps) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-xl border bg-card p-4 transition-all duration-200 hover:-translate-y-1 hover:border-border/80 hover:bg-accent hover:shadow-md"
    >
      {/* Icon */}
      <div
        className={cn(
          'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg',
          iconBg
        )}
      >
        <div className={cn('h-5 w-5', iconColor)}>{icon}</div>
      </div>

      {/* Content */}
      <div className="flex flex-col">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </Link>
  )
}

export function QuickLinks() {
  return (
    <section className="mb-8 grid gap-4 sm:grid-cols-2">
      <QuickLink
        href="/summary"
        icon={<Zap />}
        iconBg="bg-yellow-500/10"
        iconColor="text-yellow-500"
        title="일일 요약"
        description="오늘의 주요 뉴스"
      />
      <QuickLink
        href="/categories"
        icon={<TrendingUp />}
        iconBg="bg-blue-500/10"
        iconColor="text-blue-500"
        title="카테고리"
        description="주제별 뉴스 탐색"
      />
    </section>
  )
}
