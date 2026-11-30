import { useState, useEffect } from 'react'
import { MarketIndexCard } from '@/components/MarketIndexCard'
import { MarketChart } from '@/components/MarketChart'
import { Watchlist } from '@/components/Watchlist'
import { NewsSection } from '@/components/NewsSection'
import { AIInsightsPanel } from '@/components/AIInsightsPanel'
import { StockAnalysisWorkspace } from '@/components/StockAnalysisWorkspace'
import type { MarketIndex } from '@/types'
import { marketDataService } from '@/services/marketDataService'
import { RefreshCw, Clock } from 'lucide-react'

export function Dashboard() {
  const [indices, setIndices] = useState<MarketIndex[]>([])
  const [marketStatus, setMarketStatus] = useState<string>('closed')
  const [marketReason, setMarketReason] = useState<string>('Loading status...')
  const [loading, setLoading] = useState<boolean>(true)
  const [lastRefreshed, setLastRefreshed] = useState<string>('')

  const loadMarketData = async (refresh = false) => {
    setLoading(true)
    try {
      const overview = await marketDataService.getMarketOverview(refresh)
      if (overview.indices.length > 0) {
        setIndices(overview.indices)
      }
      setMarketStatus(overview.marketStatus)
      setMarketReason(overview.reason)
      setLastRefreshed(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
    } catch (err) {
      console.error('Failed to load dashboard market overview:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMarketData()
  }, [])

  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Market Overview */}
      <section>
        <div className="flex flex-wrap items-center justify-between mb-4 gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-text-primary">Market Overview</h3>
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1 ${
                marketStatus === 'open'
                  ? 'bg-accent-green-dim text-accent-green'
                  : 'bg-surface-tertiary text-text-muted'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${marketStatus === 'open' ? 'bg-accent-green animate-pulse' : 'bg-text-muted'}`} />
                {marketReason}
              </span>
            </div>
            <p className="text-xs text-text-muted mt-0.5">
              Real Indian market indices (NSE & BSE) • 15m delay during trading hours
            </p>
          </div>

          <div className="flex items-center gap-2">
            {lastRefreshed && (
              <span className="text-[11px] text-text-muted flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>Refreshed: {lastRefreshed}</span>
              </span>
            )}
            <button
              onClick={() => loadMarketData(true)}
              disabled={loading}
              className="p-1.5 rounded-lg border border-border-primary hover:bg-surface-hover text-text-muted hover:text-text-primary transition-colors disabled:opacity-40"
              title="Refresh market data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-accent-green' : ''}`} />
            </button>
          </div>
        </div>

        {loading && indices.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-surface-secondary border border-border-primary rounded-xl p-4 h-28 animate-pulse">
                <div className="h-3 w-20 bg-surface-hover rounded mb-3" />
                <div className="h-6 w-32 bg-surface-hover rounded mb-2" />
                <div className="h-2 w-16 bg-surface-hover rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {indices.map((index) => (
              <MarketIndexCard key={index.id} index={index} />
            ))}
          </div>
        )}
      </section>

      {/* Chart */}
      <section>
        <MarketChart defaultSymbol="^NSEI" />
      </section>

      {/* Two column: Watchlist + News */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section>
          <Watchlist compact />
        </section>
        <section>
          <NewsSection compact />
        </section>
      </div>

      {/* Two column: AI Insights + Stock Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section>
          <AIInsightsPanel compact />
        </section>
        <section>
          <StockAnalysisWorkspace compact />
        </section>
      </div>
    </div>
  )
}
