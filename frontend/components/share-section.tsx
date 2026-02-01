'use client'

import { useState } from 'react'
import { Share2, Twitter, Send, Check, Link2 } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Share Section Component
 *
 * Share buttons with:
 * - Twitter/X button (#1DA1F2)
 * - Telegram button (#229ED9)
 * - Copy link button
 */
interface ShareSectionProps {
  title?: string
  url?: string
}

export function ShareSection({ title = '', url = '' }: ShareSectionProps) {
  const [copied, setCopied] = useState(false)

  // Get current page URL if not provided
  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '')
  const shareTitle = title || '비트코인 뉴스 기사'

  const handleTwitterShare = () => {
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`
    window.open(twitterUrl, '_blank', 'width=550,height=420')
  }

  const handleTelegramShare = () => {
    const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareTitle)}`
    window.open(telegramUrl, '_blank', 'width=550,height=420')
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy link:', err)
    }
  }

  return (
    <div className="my-8 rounded-xl border bg-card p-6">
      <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
        <Share2 className="h-4 w-4" />
        공유하기
      </h4>

      <div className="flex flex-wrap gap-3">
        {/* Twitter/X Button */}
        <button
          onClick={handleTwitterShare}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#1DA1F2] text-white hover:bg-[#1a91da] transition-colors"
          aria-label="Twitter/X로 공유"
        >
          <Twitter className="h-4 w-4" />
          <span>X (Twitter)</span>
        </button>

        {/* Telegram Button */}
        <button
          onClick={handleTelegramShare}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#229ED9] text-white hover:bg-[#1e8bc4] transition-colors"
          aria-label="Telegram으로 공유"
        >
          <Send className="h-4 w-4" />
          <span>Telegram</span>
        </button>

        {/* Copy Link Button */}
        <button
          onClick={handleCopyLink}
          className={cn(
            'inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-colors',
            copied
              ? 'border-bullish bg-bullish/10 text-bullish'
              : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
          )}
          aria-label="링크 복사"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              <span>복사됨</span>
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" />
              <span>링크 복사</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
