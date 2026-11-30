import { useState, useEffect } from 'react'
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import type { TimeFrame, ChartDataPoint } from '@/types'
import { BarChart3, RefreshCw, AlertCircle } from 'lucide-react'
import { EmptyState } from '@/components/ui'
import { marketDataService } from '@/services/marketDataService'

const TIMEFRAMES: TimeFrame[] = ['1D', '1W', '1M', '3M', '6M', '1Y']

interface MarketChartProps {
  data?: ChartDataPoint[]
  symbol?: string
  defaultSymbol?: string
  onTimeframeChange?: (timeframe: TimeFrame) => void
}

export function MarketChart({
  data: externalData,
  symbol: propSymbol,
  defaultSymbol = '^NSEI',
}: MarketChartProps) {
  const currentSymbol = propSymbol || defaultSymbol
  const [activeTimeframe, setActiveTimeframe] = useState<TimeFrame>('1M')
  const [chartData, setChartData] = useState<ChartDataPoint[]>(externalData || [])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (externalData && externalData.length > 0) {
      setChartData(externalData)
      return
    }

    if (!currentSymbol || currentSymbol === 'Select a stock') {
      setChartData([])
      return
    }

    let isMounted = true
    const fetchData = async (refresh = false) => {
      setLoading(true)
      setError(null)
      try {
        const points = await marketDataService.getHistoricalData(currentSymbol, activeTimeframe, refresh)
        if (isMounted) {
          setChartData(points)
          if (points.length === 0) {
            setError(`No historical data returned for ${currentSymbol} on ${activeTimeframe}`)
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Failed to fetch historical data')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchData()

    return () => {
      isMounted = false
    }
  }, [currentSymbol, activeTimeframe, externalData])

  const handleRefresh = async () => {
    if (!currentSymbol || currentSymbol === 'Select a stock') return
    setLoading(true)
    setError(null)
    try {
      const points = await marketDataService.getHistoricalData(currentSymbol, activeTimeframe, true)
      setChartData(points)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh chart data')
    } finally {
      setLoading(false)
    }
  }

  const displayName = currentSymbol === '^NSEI' ? 'NIFTY 50' : currentSymbol === '^BSESN' ? 'SENSEX' : currentSymbol

  return (
    <div className="bg-surface-secondary border border-border-primary rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between px-5 py-4 border-b border-border-primary gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-text-primary">
              {displayName} Price Chart
            </h3>
            {chartData.length > 0 && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-green-dim text-accent-green font-medium">
                Real Historical Data
              </span>
            )}
          </div>
          <p className="text-xs text-text-muted mt-0.5">
            {loading
              ? 'Loading market history from exchange...'
              : chartData.length > 0
              ? `${chartData.length} candles • Timeframe: ${activeTimeframe}`
              : 'Select a stock or symbol to load historical candles'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-surface-tertiary rounded-lg p-0.5">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                onClick={() => setActiveTimeframe(tf)}
                disabled={loading}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  activeTimeframe === tf
                    ? 'bg-surface-hover text-text-primary'
                    : 'text-text-muted hover:text-text-secondary disabled:opacity-50'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            onClick={handleRefresh}
            disabled={loading || !currentSymbol || currentSymbol === 'Select a stock'}
            className="p-1.5 rounded-lg border border-border-primary hover:bg-surface-hover text-text-muted hover:text-text-primary transition-colors disabled:opacity-40"
            title="Refresh chart data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-accent-green' : ''}`} />
          </button>
        </div>
      </div>

      <div className="p-5">
        {loading && chartData.length === 0 ? (
          <div className="h-[300px] flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-8 h-8 text-accent-green animate-spin" />
            <p className="text-xs text-text-muted">Fetching historical candles for {displayName}...</p>
          </div>
        ) : error && chartData.length === 0 ? (
          <div className="h-[300px] flex flex-col items-center justify-center gap-3">
            <AlertCircle className="w-8 h-8 text-accent-red" />
            <p className="text-sm font-medium text-text-primary">Historical Data Unavailable</p>
            <p className="text-xs text-text-muted max-w-sm text-center">{error}</p>
            <button
              onClick={handleRefresh}
              className="mt-2 px-3 py-1.5 bg-surface-tertiary border border-border-primary hover:bg-surface-hover text-xs text-text-primary rounded-lg transition-colors"
            >
              Retry
            </button>
          </div>
        ) : chartData.length > 0 ? (
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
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
                  tickFormatter={(val: number) => val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as ChartDataPoint
                      return (
                        <div className="bg-[#1e2231] border border-[#2a2f42] rounded-lg p-2.5 text-xs text-[#e8eaf0] shadow-xl">
                          <p className="text-text-muted font-medium mb-1">{data.date}</p>
                          <div className="space-y-0.5">
                            <p className="font-semibold text-accent-green">
                              Close: ₹{data.value?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </p>
                            {data.open != null && (
                              <div className="text-[11px] text-text-secondary grid grid-cols-2 gap-x-3 pt-1 border-t border-border-primary/50">
                                <span>Open: ₹{data.open.toFixed(2)}</span>
                                <span>High: ₹{data.high?.toFixed(2)}</span>
                                <span>Low: ₹{data.low?.toFixed(2)}</span>
                                {data.volume ? <span>Vol: {data.volume.toLocaleString('en-IN')}</span> : null}
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    }
                    return null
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
            description="Select a stock symbol or index to view historical price candles. Timeframe controls adjust range and candle intervals."
          />
        )}
      </div>
    </div>
  )
}
