import { useState, useEffect } from 'react'
import { Plus, Trash2, Eye, TrendingUp, TrendingDown } from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import type { WatchlistItem } from '@/types'
import { getWatchlist, removeFromWatchlist } from '@/services/watchlistService'
import { EmptyState, SectionCard } from '@/components/ui'

export function Watchlist({ compact = false }: { compact?: boolean }) {
  const [items, setItems] = useState<WatchlistItem[]>([])

  useEffect(() => {
    setItems(getWatchlist())
  }, [])

  const handleRemove = (id: string) => {
    removeFromWatchlist(id)
    setItems(getWatchlist())
  }

  const content = items.length === 0 ? (
    <EmptyState
      icon={Eye}
      title="Watchlist is empty"
      description="Add stocks to your watchlist to track their performance. Use the search bar or Stock Research to find stocks."
    />
  ) : (
    <div className="space-y-1">
      {items.map((item) => {
        const isPositive = item.change >= 0
        const sparkData = item.sparklineData.map((v: number, i: number) => ({ v, i }))

        return (
          <div
            key={item.id}
            className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-surface-hover transition-colors group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="min-w-0">
                <p className="text-sm font-medium text-text-primary">{item.symbol}</p>
                <p className="text-xs text-text-muted truncate max-w-[120px]">{item.companyName}</p>
              </div>
            </div>

            {!compact && sparkData.length > 1 && (
              <div className="w-16 h-8 mx-3 hidden sm:block">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparkData}>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke={isPositive ? '#10b981' : '#ef4444'}
                      strokeWidth={1}
                      fill="transparent"
                      dot={false}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-medium text-text-primary tabular-nums">
                  {item.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </p>
                <div className={`flex items-center gap-1 justify-end text-xs ${
                  isPositive ? 'text-accent-green' : 'text-accent-red'
                }`}>
                  {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  <span className="tabular-nums">{isPositive ? '+' : ''}{item.changePercent.toFixed(2)}%</span>
                </div>
              </div>

              <button
                onClick={() => handleRemove(item.id)}
                className="p-1.5 rounded-md opacity-0 group-hover:opacity-100 hover:bg-accent-red-dim
                  text-text-muted hover:text-accent-red transition-all"
                title="Remove from watchlist"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )

  if (compact) {
    return (
      <SectionCard
        title="Watchlist"
        headerRight={
          <button
            className="flex items-center gap-1 text-xs text-text-muted hover:text-accent-green transition-colors"
            title="Add stocks via Stock Research"
            disabled
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        }
      >
        {content}
      </SectionCard>
    )
  }

  return content
}
