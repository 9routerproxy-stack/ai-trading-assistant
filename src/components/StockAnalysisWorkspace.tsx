import { useState } from 'react'
import { Search, FileText } from 'lucide-react'
import type { StockAnalysisRequest } from '@/types'
import { SectionCard } from '@/components/ui'

const ANALYSIS_STEPS = [
  'Select a company',
  'Collect stock data',
  'Retrieve historical performance',
  'Collect company information',
  'Retrieve relevant news',
  'Analyze news and sentiment',
  'Examine trends and indicators',
  'Generate research report',
]

export function StockAnalysisWorkspace({ compact = false }: { compact?: boolean }) {
  const [request, setRequest] = useState<StockAnalysisRequest>({
    symbol: '',
    companyName: '',
    exchange: null,
  })

  const content = (
    <div>
      {/* Input section */}
      <div className="space-y-3 mb-6">
        <div>
          <label className="text-xs font-medium text-text-secondary mb-1.5 block">Company Name</label>
          <input
            type="text"
            value={request.companyName}
            onChange={(e) => setRequest({ ...request, companyName: e.target.value })}
            placeholder="e.g. Reliance Industries"
            className="w-full bg-surface-tertiary border border-border-primary rounded-lg px-3 py-2.5
              text-sm text-text-primary placeholder:text-text-muted outline-none
              focus:border-accent-green/50 transition-colors"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1.5 block">Symbol</label>
            <input
              type="text"
              value={request.symbol}
              onChange={(e) => setRequest({ ...request, symbol: e.target.value.toUpperCase() })}
              placeholder="e.g. RELIANCE"
              className="w-full bg-surface-tertiary border border-border-primary rounded-lg px-3 py-2.5
                text-sm text-text-primary placeholder:text-text-muted outline-none
                focus:border-accent-green/50 transition-colors uppercase"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1.5 block">Exchange</label>
            <input
              type="text"
              value={request.exchange || ''}
              onChange={(e) => setRequest({ ...request, exchange: e.target.value || null })}
              placeholder="e.g. NSE"
              className="w-full bg-surface-tertiary border border-border-primary rounded-lg px-3 py-2.5
                text-sm text-text-primary placeholder:text-text-muted outline-none
                focus:border-accent-green/50 transition-colors uppercase"
            />
          </div>
        </div>

        <button
          disabled={!request.symbol && !request.companyName}
          className="w-full flex items-center justify-center gap-2 bg-accent-green/10 text-accent-green
            py-2.5 rounded-lg text-sm font-medium hover:bg-accent-green/20 transition-colors
            disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-accent-green/10"
          title="Analysis will be available when data and AI providers are connected"
        >
          <Search className="w-4 h-4" />
          <span>Analyze Stock</span>
        </button>
        <p className="text-[10px] text-text-muted text-center">
          Analysis requires connected market data and AI providers
        </p>
      </div>

      {/* Analysis workflow steps */}
      <div>
        <h4 className="text-xs font-medium text-text-secondary mb-3">Analysis Workflow</h4>
        <div className="space-y-1">
          {ANALYSIS_STEPS.map((step, i) => (
            <div key={i} className="flex items-center gap-3 py-2 px-3 rounded-lg bg-surface-tertiary/50">
              <div className="w-5 h-5 rounded-full bg-surface-hover flex items-center justify-center shrink-0">
                <span className="text-[10px] font-medium text-text-muted">{i + 1}</span>
              </div>
              <span className="text-xs text-text-secondary">{step}</span>
              <div className="ml-auto">
                <div className="w-4 h-4 rounded-full border border-border-secondary" title="Not started" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  if (compact) {
    return (
      <SectionCard
        title="Stock Analysis"
        headerRight={
          <div className="flex items-center gap-1 text-[10px] text-text-muted">
            <FileText className="w-3 h-3" />
            <span>Research workspace</span>
          </div>
        }
      >
        {content}
      </SectionCard>
    )
  }

  return content
}
