import { StockAnalysisWorkspace } from '@/components/StockAnalysisWorkspace'
import { MarketChart } from '@/components/MarketChart'
import { SectionCard, EmptyState } from '@/components/ui'
import { Building2 } from 'lucide-react'

export function StockResearchPage() {
  return (
    <div className="space-y-6 max-w-[1400px]">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2">
          <StockAnalysisWorkspace compact />
        </div>
        <div className="lg:col-span-3">
          <MarketChart symbol="Select a stock" />
        </div>
      </div>

      <SectionCard title="Company Information">
        <EmptyState
          icon={Building2}
          title="No company selected"
          description="Enter a stock symbol above to view company information, fundamentals, and historical performance."
        />
      </SectionCard>
    </div>
  )
}
