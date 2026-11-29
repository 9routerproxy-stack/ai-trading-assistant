import { useState } from 'react'
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import type { TimeFrame, ChartDataPoint } from '@/types'
import { BarChart3 } from 'lucide-react'
import { EmptyState } from '@/components/ui'

const TIMEFRAMES: TimeFrame[] = ['1D', '1W', '1M', '3M', '6M', '1Y']

export function MarketChart({ data = [], symbol }: { data?: ChartDataPoint[]; symbol?: string }) {
  const [activeTimeframe, setActiveTimeframe] = useState<TimeFrame>('1M')

  return (
    <div className="bg-surface-secondary border border-border-primary rounded-xl">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border-primary">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">
            {symbol ? `${symbol} Price Chart` : 'Market Performance'}
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            {data.length > 0 ? 'Historical price data' : 'Connect a data provider to view charts'}
          </p>
        </div>
        <div className="flex items-center gap-1 bg-surface-tertiary rounded-lg p-0.5">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => setActiveTimeframe(tf)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeTimeframe === tf
                  ? 'bg-surface-hover text-text-primary'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5">
        {data.length > 0 ? (
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2f42" vertical={false} />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  dx={-8}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e2231',
                    border: '1px solid #2a2f42',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#e8eaf0',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#chartGradient)"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState
            icon={BarChart3}
            title="No chart data available"
            description="Chart data will appear here when a market data provider is connected. Select a timeframe above to configure the view."
          />
        )}
      </div>
    </div>
  )
}
