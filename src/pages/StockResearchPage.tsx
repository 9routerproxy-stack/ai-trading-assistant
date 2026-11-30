import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { StockAnalysisWorkspace } from '@/components/StockAnalysisWorkspace'
import { MarketChart } from '@/components/MarketChart'
import { CompanyFundamentalsWorkspace } from '@/components/fundamentals/CompanyFundamentalsWorkspace'
import { SectionCard, EmptyState } from '@/components/ui'
import { Building2, Globe, Clock, Layers, Sparkles } from 'lucide-react'
import type { StockQuote } from '@/types'

export function StockResearchPage() {
  const navigate = useNavigate()
  const [selectedStock, setSelectedStock] = useState<StockQuote | null>(null)
  const [activeSymbol, setActiveSymbol] = useState<string>('RELIANCE')

  const handleSelectStock = (stock: StockQuote | null) => {
    setSelectedStock(stock)
    if (stock?.symbol) {
      setActiveSymbol(stock.symbol)
    }
  }

  const handleSelectPeer = (symbol: string) => {
    setActiveSymbol(symbol)
  }

  return (
    <div className="space-y-6 max-w-[1400px]">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2">
          <StockAnalysisWorkspace compact onSelectStock={handleSelectStock} />
        </div>
        <div className="lg:col-span-3">
          <MarketChart symbol={selectedStock?.symbol || activeSymbol} defaultSymbol="RELIANCE" />
        </div>
      </div>

      <SectionCard
        title="Company Information & Quote Summary"
        headerRight={
          selectedStock && selectedStock.price !== null ? (
            <button
              onClick={() => navigate(`/analysis?symbol=${selectedStock.symbol}&timeframe=1M`)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-accent-blue/15 hover:bg-accent-blue/25 text-accent-blue text-xs font-medium transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Analyze with Claude AI</span>
            </button>
          ) : undefined
        }
      >
        {selectedStock && selectedStock.dataStatus !== 'unavailable' && selectedStock.price !== null ? (
          <div className="space-y-4">
            {/* Claude AI Research Callout */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-accent-blue/10 border border-accent-blue/20">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-accent-blue/20 flex items-center justify-center text-accent-blue shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-text-primary">
                    Claude AI Research Available for {selectedStock.symbol}
                  </h4>
                  <p className="text-[11px] text-text-muted">
                    Generate an evidence-grounded research report synthesizing price action, news, and scenario analysis.
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate(`/analysis?symbol=${selectedStock.symbol}&timeframe=1M`)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent-blue hover:bg-accent-blue/90 text-white text-xs font-medium transition-colors shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Launch AI Analysis</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-surface-tertiary/40 border border-border-primary">
              <div>
                <h3 className="text-lg font-bold text-text-primary">{selectedStock.companyName}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs px-2 py-0.5 rounded bg-accent-blue/10 text-accent-blue font-medium">
                    {selectedStock.exchange}
                  </span>
                  <span className="text-xs font-mono text-text-muted">{selectedStock.symbol}</span>
                  <span className="text-xs text-text-muted">• Currency: {selectedStock.currency}</span>
                </div>
              </div>

              <div className="text-right">
                <p className="text-2xl font-bold text-text-primary tabular-nums">
                  ₹{selectedStock.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </p>
                <p className={`text-xs font-medium tabular-nums ${
                  (selectedStock.change ?? 0) >= 0 ? 'text-accent-green' : 'text-accent-red'
                }`}>
                  {(selectedStock.change ?? 0) >= 0 ? '+' : ''}{(selectedStock.change ?? 0).toFixed(2)} ({(selectedStock.changePercent ?? 0).toFixed(2)}%)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3 rounded-lg bg-surface-tertiary/20 border border-border-primary/50">
                <span className="text-xs text-text-muted block">Day Range</span>
                <span className="text-sm font-medium text-text-primary mt-1 block tabular-nums">
                  {selectedStock.dayLow ? `₹${selectedStock.dayLow.toFixed(2)}` : 'N/A'} - {selectedStock.dayHigh ? `₹${selectedStock.dayHigh.toFixed(2)}` : 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-surface-tertiary/20 border border-border-primary/50">
                <span className="text-xs text-text-muted block">Previous Close</span>
                <span className="text-sm font-medium text-text-primary mt-1 block tabular-nums">
                  {selectedStock.previousClose ? `₹${selectedStock.previousClose.toFixed(2)}` : 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-surface-tertiary/20 border border-border-primary/50">
                <span className="text-xs text-text-muted block">Trading Volume</span>
                <span className="text-sm font-medium text-text-primary mt-1 block tabular-nums">
                  {selectedStock.volume ? selectedStock.volume.toLocaleString('en-IN') : 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-surface-tertiary/20 border border-border-primary/50">
                <span className="text-xs text-text-muted block">Data Freshness</span>
                <span className="text-sm font-medium text-text-primary mt-1 block">
                  {selectedStock.delayNotice || 'Exchange Feed'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between text-xs text-text-muted pt-2 border-t border-border-primary">
              <span className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                Source: {selectedStock.source}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Timestamp: {selectedStock.timestamp ? new Date(selectedStock.timestamp).toLocaleString() : 'N/A'}
              </span>
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                Status: <span className="capitalize">{selectedStock.dataStatus}</span>
              </span>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={Building2}
            title="No company selected"
            description="Enter a stock symbol above (such as RELIANCE, TCS, INFY, HDFCBANK) and click 'Get Live Quote' to view company information, exchange metrics, and historical performance."
          />
        )}
      </SectionCard>

      {/* Company Fundamentals, Financial Statements & Multi-Year Research */}
      <CompanyFundamentalsWorkspace
        symbol={selectedStock?.symbol || activeSymbol}
        onSelectSymbol={handleSelectPeer}
      />
    </div>
  )
}
