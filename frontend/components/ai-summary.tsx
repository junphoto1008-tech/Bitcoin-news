'use client'

import { Sparkles } from 'lucide-react'

/**
 * AI Summary Component
 *
 * Displays AI-generated summary with:
 * - AI icon and title (#F7931A)
 * - Summary content with 1.8 line height
 * - Border with #F7931A
 */
interface AISummaryProps {
  summary: string | null
}

export function AISummary({ summary }: AISummaryProps) {
  if (!summary) return null

  return (
    <div className="my-8 rounded-xl border-2 border-primary/30 bg-primary/5 p-6">
      {/* Title with Icon */}
      <div className="mb-4 flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-bold text-primary">AI 요약</h3>
      </div>

      {/* Summary Content */}
      <p className="leading-[1.8] text-foreground">
        {summary}
      </p>
    </div>
  )
}
