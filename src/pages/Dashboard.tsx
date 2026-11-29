import { MarketIndexCard } from '@/components/MarketIndexCard'
import { MarketChart } from '@/components/MarketChart'
import { Watchlist } from '@/components/Watchlist'
import { NewsSection } from '@/components/NewsSection'
import { AIInsightsPanel } from '@/components/AIInsightsPanel'
import { StockAnalysisWorkspace } from '@/components/StockAnalysisWorkspace'
import type { MarketIndex } from '@/types'

// ponytail: demo data for UI development only. Replace with marketDataService when provider connected.
const DEMO_INDICES: MarketIndex[] = [
  {
    id: 'nifty50',
    name: 'NIFTY 50',
    value: 24857.30,
    change: 142.65,
    changePercent: 0.58,
    status: 'closed',
    lastUpdated: 'Sample data — not live',
    sparklineData: [24500, 24620, 24580, 24700, 24650, 24750, 24810, 24780, 24857],
  },
  {
    id: 'sensex',
    name: 'SENSEX',
    value: 81709.12,
    change: -231.44,
    changePercent: -0.28,
    status: 'closed',
    lastUpdated: 'Sample data — not live',
    sparklineData: [82100, 81900, 82050, 81800, 81750, 81850, 81700, 81650, 81709],
  },
  {
    id: 'banknifty',
    name: 'BANK NIFTY',
    value: 53245.80,
    change: 387.20,
    changePercent: 0.73,
    status: 'closed',
    lastUpdated: 'Sample data — not live',
    sparklineData: [52700, 52850, 52900, 53000, 52950, 53100, 53150, 53200, 53245],
  },
]

export function Dashboard() {
  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Market Overview */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-text-primary">Market Overview</h3>
            <p className="text-xs text-text-muted mt-0.5">
              Displaying sample data for UI preview — connect a data provider for live updates
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DEMO_INDICES.map((index) => (
            <MarketIndexCard key={index.id} index={index} isDemo />
          ))}
        </div>
      </section>

      {/* Chart */}
      <section>
        <MarketChart />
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
