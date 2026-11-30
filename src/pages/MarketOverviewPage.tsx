import { useState, useEffect } from 'react'
import { TrendingUp, RefreshCw, Clock } from 'lucide-react'
import { MarketChart } from '@/components/MarketChart'
import { MarketIndexCard } from '@/components/MarketIndexCard'
import { SectionCard, EmptyState } from '@/components/ui'
import type { MarketIndex } from '@/types'
import { marketDataService } from '@/services/marketDataService'

export function MarketOverviewPage() {
  const [indices, setIndices] = useState<MarketIndex[]>([])
  const [marketStatus, setMarketStatus] = useState<string>('closed')
  const [marketReason, setMarketReason] = useState<string>('Connecting to Indian exchanges...')
  const [loading, setLoading] = useState<boolean>(true)
  const [lastRefreshed, setLastRefreshed] = useState<string>('')
  const [selectedChartIndex, setSelectedChartIndex] = useState<string>('^NSEI')

  const loadData = async (refresh = false) => {
    setLoading(true)
    try {
      const overview = await marketDataService.getMarketOverview(refresh)
      if (overview.indices.length > 0) {
        setIndices(overview.indices)
      }
      setMarketStatus(overview.marketStatus)
      setMarketReason(overview.reason)
      setLastRefreshed(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
    } catch (err) {
      console.error('Error loading market overview page data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  return (
    <div className="space-y-6 max-w-[1400px]">
      <div className="bg-surface-secondary border border-border-primary rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${marketStatus === 'open' ? 'bg-accent-green animate-pulse' : 'bg-accent-amber'}`} />
          <div>
            <p className="text-xs font-medium text-text-primary">
              Live Indian Market Data ({marketReason})
            </p>
            <p className="text-[11px] text-text-muted mt-0.5">
              Tracking NSE & BSE benchmarks with 15-minute delayed quotes during regular trading hours.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {lastRefreshed && (
            <span className="text-xs text-text-muted flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{lastRefreshed}</span>
            </span>
          )}
          <button
            onClick={() => loadData(true)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-primary text-xs text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-accent-green' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading && indices.length === 0 ? (
          [1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-surface-secondary border border-border-primary rounded-xl p-4 h-28 animate-pulse">
              <div className="h-3 w-20 bg-surface-hover rounded mb-3" />
              <div className="h-6 w-32 bg-surface-hover rounded mb-2" />
              <div className="h-2 w-16 bg-surface-hover rounded" />
            </div>
          ))
        ) : (
          indices.map((idx) => (
            <div
              key={idx.id}
              onClick={() => setSelectedChartIndex(idx.symbol || idx.name)}
              className="cursor-pointer"
            >
              <MarketIndexCard index={idx} />
            </div>
          ))
        )}
      </div>

      <MarketChart symbol={selectedChartIndex} />

      <SectionCard title="Market Sectors">
        <EmptyState
          icon={TrendingUp}
          title="Sector performance overview"
          description="Track top Indian sectoral indices such as BANK NIFTY, NIFTY IT, and NIFTY AUTO by selecting their cards above to inspect historical trends."
        />
      </SectionCard>
    </div>
  )
}
