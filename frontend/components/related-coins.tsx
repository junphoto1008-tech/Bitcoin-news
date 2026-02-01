'use client'

import { TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Related Coins Component
 *
 * Displays coin tags with:
 * - Coin tags: BTC (active border), ETH, etc.
 * - Clickable tags
 */
interface RelatedCoinsProps {
  coins: string[] | null
  activeCoin?: string
  onCoinClick?: (coin: string) => void
}

export function RelatedCoins({ coins, activeCoin, onCoinClick }: RelatedCoinsProps) {
  if (!coins || coins.length === 0) return null

  return (
    <div className="my-6">
      <div className="mb-3 flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <TrendingUp className="h-4 w-4" />
        <span>관련 코인</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {coins.map((coin) => (
          <button
            key={coin}
            onClick={() => onCoinClick?.(coin)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-full border transition-all',
              activeCoin === coin
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
            )}
          >
            <span>{coin}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
