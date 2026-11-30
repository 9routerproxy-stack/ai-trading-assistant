import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, FileText, AlertCircle, RefreshCw, BookmarkPlus, Check, Sparkles } from 'lucide-react'
import type { StockAnalysisRequest, StockQuote } from '@/types'
import { SectionCard } from '@/components/ui'
import { marketDataService } from '@/services/marketDataService'
import { addToWatchlist, isInWatchlist } from '@/services/watchlistService'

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

interface StockAnalysisWorkspaceProps {
  compact?: boolean
  onSelectStock?: (quote: StockQuote | null) => void
}

export function StockAnalysisWorkspace({ compact = false, onSelectStock }: StockAnalysisWorkspaceProps) {
  const navigate = useNavigate()
  const [request, setRequest] = useState<StockAnalysisRequest>({
    symbol: '',
    companyName: '',
    exchange: null,
  })
  const [loading, setLoading] = useState(false)
  const [quote, setQuote] = useState<StockQuote | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [addedToWatchlist, setAddedToWatchlist] = useState(false)

  const handleFetchStock = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const sym = request.symbol.trim() || request.companyName.trim()
    if (!sym) return

    setLoading(true)
    setError(null)
    setAddedToWatchlist(false)

    try {
      const data = await marketDataService.getStockQuote(sym, true)
      setQuote(data)
      if (onSelectStock) {
        onSelectStock(data)
      }
      if (!data || data.dataStatus === 'unavailable') {
        setError(data?.delayNotice || `Symbol "${sym}" is invalid, delisted, or not found on NSE/BSE.`)
      } else {
        setRequest({
          symbol: data.symbol,
          companyName: data.companyName,
          exchange: data.exchange,
        })
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error retrieving stock quote'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleAddToWatchlist = () => {
    if (!quote || quote.price === null) return
    addToWatchlist({
      id: quote.symbol,
      symbol: quote.symbol,
      companyName: quote.companyName,
      exchange: quote.exchange,
      price: quote.price,
      change: quote.change ?? 0,
      changePercent: quote.changePercent ?? 0,
      sparklineData: quote.sparklineData || [quote.previousClose ?? quote.price, quote.price],
      lastUpdated: quote.timestamp ? new Date(quote.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
      dataStatus: quote.dataStatus,
    })
    setAddedToWatchlist(true)
  }

  const content = (
    <div>
      {/* Input section */}
      <form onSubmit={handleFetchStock} className="space-y-3 mb-6">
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
            <label className="text-xs font-medium text-text-secondary mb-1.5 block">Symbol (NSE/BSE)</label>
            <input
              type="text"
              value={request.symbol}
              onChange={(e) => setRequest({ ...request, symbol: e.target.value.toUpperCase() })}
              placeholder="e.g. RELIANCE, TCS, INFY"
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
              placeholder="NSE or BSE"
              className="w-full bg-surface-tertiary border border-border-primary rounded-lg px-3 py-2.5
                text-sm text-text-primary placeholder:text-text-muted outline-none
                focus:border-accent-green/50 transition-colors uppercase"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || (!request.symbol && !request.companyName)}
          className="w-full flex items-center justify-center gap-2 bg-accent-green/10 text-accent-green
            py-2.5 rounded-lg text-sm font-medium hover:bg-accent-green/20 transition-colors
            disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-accent-green/10"
        >
          {loading ? (
            <RefreshCw className="w-4 h-4 animate-spin text-accent-green" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          <span>{loading ? 'Fetching Quote...' : 'Get Live Quote & Analyze'}</span>
        </button>
      </form>

      {/* Quote result card */}
      {quote && quote.dataStatus !== 'unavailable' && quote.price !== null && (
        <div className="mb-6 p-4 rounded-xl bg-surface-tertiary/70 border border-border-primary space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-accent-blue/10 text-accent-blue">
                  {quote.exchange}
                </span>
                <h4 className="text-sm font-semibold text-text-primary">{quote.companyName}</h4>
              </div>
              <p className="text-xs text-text-muted mt-0.5">{quote.symbol}</p>
            </div>

            <button
              onClick={handleAddToWatchlist}
              disabled={addedToWatchlist || isInWatchlist(quote.symbol)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-primary text-xs text-text-secondary hover:text-accent-green hover:border-accent-green/50 transition-colors disabled:opacity-60"
            >
              {addedToWatchlist || isInWatchlist(quote.symbol) ? (
                <>
                  <Check className="w-3.5 h-3.5 text-accent-green" />
                  <span className="text-accent-green">Watched</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Watch</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold text-text-primary tabular-nums">
              ₹{quote.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <span className={`text-xs font-medium tabular-nums ${
              (quote.change ?? 0) >= 0 ? 'text-accent-green' : 'text-accent-red'
            }`}>
              {(quote.change ?? 0) >= 0 ? '+' : ''}{(quote.change ?? 0).toFixed(2)} ({(quote.changePercent ?? 0).toFixed(2)}%)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-border-primary/50 text-[11px] text-text-muted">
            <div>
              <span>Day High: </span>
              <span className="text-text-secondary font-medium tabular-nums">
                {quote.dayHigh ? `₹${quote.dayHigh.toFixed(2)}` : 'N/A'}
              </span>
            </div>
            <div>
              <span>Day Low: </span>
              <span className="text-text-secondary font-medium tabular-nums">
                {quote.dayLow ? `₹${quote.dayLow.toFixed(2)}` : 'N/A'}
              </span>
            </div>
            <div>
              <span>Prev Close: </span>
              <span className="text-text-secondary font-medium tabular-nums">
                {quote.previousClose ? `₹${quote.previousClose.toFixed(2)}` : 'N/A'}
              </span>
            </div>
            {quote.volume ? (
              <div className="col-span-2 sm:col-span-3">
                <span>Volume: </span>
                <span className="text-text-secondary font-medium tabular-nums">
                  {quote.volume.toLocaleString('en-IN')} shares
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border-primary/40 text-[10px] text-text-muted">
            <span>Source: {quote.source}</span>
            <span>{quote.delayNotice || (quote.timestamp ? `Updated: ${new Date(quote.timestamp).toLocaleTimeString()}` : '')}</span>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate(`/analysis?symbol=${quote.symbol}&timeframe=1M`)}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-accent-blue/15 hover:bg-accent-blue/25 text-accent-blue text-xs font-medium transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Analyze {quote.symbol} with Claude AI</span>
            </button>
          </div>
        </div>
      )}

      {/* Unavailable quote state */}
      {error && (
        <div className="mb-6 p-3.5 rounded-xl bg-accent-red-dim/30 border border-accent-red/20 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-accent-red shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium text-accent-red">Stock Data Unavailable</p>
            <p className="text-[11px] text-text-muted mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Analysis workflow steps */}
      <div>
        <h4 className="text-xs font-medium text-text-secondary mb-3">Analysis Workflow</h4>
        <div className="space-y-1">
          {ANALYSIS_STEPS.map((step, i) => {
            const isCompleted = quote && i <= 1
            return (
              <div key={i} className="flex items-center gap-3 py-2 px-3 rounded-lg bg-surface-tertiary/50">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  isCompleted ? 'bg-accent-green-dim text-accent-green' : 'bg-surface-hover text-text-muted'
                }`}>
                  <span className="text-[10px] font-medium">{i + 1}</span>
                </div>
                <span className={`text-xs ${isCompleted ? 'text-text-primary font-medium' : 'text-text-secondary'}`}>
                  {step}
                </span>
                <div className="ml-auto">
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 text-accent-green" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-border-secondary" title="Pending" />
                  )}
                </div>
              </div>
            )
          })}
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
