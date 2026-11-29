import { TrendingUp, TrendingDown } from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import type { MarketIndex } from '@/types'
import { DemoBadge } from '@/components/ui'

export function MarketIndexCard({ index, isDemo = false }: { index: MarketIndex; isDemo?: boolean }) {
  const isPositive = index.change >= 0
  const sparkData = index.sparklineData.map((v: number, i: number) => ({ v, i }))

  return (
    <div className="bg-surface-secondary border border-border-primary rounded-xl p-4 min-w-[220px]">
      <div className="flex items-start justify-between mb-2">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-xs font-medium text-text-secondary">{index.name}</h4>
            {isDemo && <DemoBadge />}
          </div>
          <p className="text-xl font-semibold text-text-primary mt-1 tabular-nums">
            {index.value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
        <div className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${
          isPositive ? 'bg-accent-green-dim text-accent-green' : 'bg-accent-red-dim text-accent-red'
        }`}>
          {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          <span>{isPositive ? '+' : ''}{index.changePercent.toFixed(2)}%</span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className={`text-xs tabular-nums ${isPositive ? 'text-accent-green' : 'text-accent-red'}`}>
          {isPositive ? '+' : ''}{index.change.toFixed(2)}
        </span>
        <span className="text-[10px] text-text-muted capitalize">{index.status}</span>
      </div>

      {sparkData.length > 1 && (
        <div className="mt-3 h-10">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkData}>
              <defs>
                <linearGradient id={`spark-${index.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isPositive ? '#10b981' : '#ef4444'} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={isPositive ? '#10b981' : '#ef4444'} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={isPositive ? '#10b981' : '#ef4444'}
                strokeWidth={1.5}
                fill={`url(#spark-${index.id})`}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="text-[10px] text-text-muted mt-2">
        Last updated: {index.lastUpdated || 'N/A'}
      </p>
    </div>
  )
}
