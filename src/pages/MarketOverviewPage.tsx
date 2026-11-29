import { TrendingUp, Info } from 'lucide-react'
import { MarketChart } from '@/components/MarketChart'
import { MarketIndexCard } from '@/components/MarketIndexCard'
import { SectionCard, EmptyState } from '@/components/ui'
import type { MarketIndex } from '@/types'

const DEMO_INDICES: MarketIndex[] = [
  {
    id: 'nifty50', name: 'NIFTY 50', value: 24857.30, change: 142.65,
    changePercent: 0.58, status: 'closed', lastUpdated: 'Sample data — not live',
    sparklineData: [24500, 24620, 24580, 24700, 24650, 24750, 24810, 24780, 24857],
  },
  {
    id: 'sensex', name: 'SENSEX', value: 81709.12, change: -231.44,
    changePercent: -0.28, status: 'closed', lastUpdated: 'Sample data — not live',
    sparklineData: [82100, 81900, 82050, 81800, 81750, 81850, 81700, 81650, 81709],
  },
  {
    id: 'banknifty', name: 'BANK NIFTY', value: 53245.80, change: 387.20,
    changePercent: 0.73, status: 'closed', lastUpdated: 'Sample data — not live',
    sparklineData: [52700, 52850, 52900, 53000, 52950, 53100, 53150, 53200, 53245],
  },
  {
    id: 'niftyit', name: 'NIFTY IT', value: 43820.50, change: -156.30,
    changePercent: -0.36, status: 'closed', lastUpdated: 'Sample data — not live',
    sparklineData: [44000, 43950, 43900, 43850, 43870, 43830, 43810, 43820, 43820],
  },
]

export function MarketOverviewPage() {
  return (
    <div className="space-y-6 max-w-[1400px]">
      <div className="bg-surface-secondary border border-border-primary rounded-xl p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-accent-amber mt-0.5 shrink-0" />
        <p className="text-xs text-text-secondary">
          Market data shown below is sample/demo data for interface preview. Live data will appear when a market data provider is configured in Settings.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {DEMO_INDICES.map((idx) => (
          <MarketIndexCard key={idx.id} index={idx} isDemo />
        ))}
      </div>

      <MarketChart />

      <SectionCard title="Market Sectors">
        <EmptyState
          icon={TrendingUp}
          title="Sector performance unavailable"
          description="Sector-wise market performance will be available when a data provider is connected."
        />
      </SectionCard>
    </div>
  )
}
