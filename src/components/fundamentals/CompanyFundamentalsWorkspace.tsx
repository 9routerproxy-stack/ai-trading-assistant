import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import type { NormalizedFundamentals } from '@/types'
import { fetchCompanyFundamentals, formatINR } from '@/services/fundamentalsService'
import { FinancialPerformanceCards } from './FinancialPerformanceCards'
import { FinancialRatiosGrid } from './FinancialRatiosGrid'
import { FinancialStatementsTable } from './FinancialStatementsTable'
import { FinancialTrendsChart } from './FinancialTrendsChart'
import { PeerComparisonTable } from './PeerComparisonTable'
import { SectionCard, EmptyState, LoadingState } from '@/components/ui'
import {
  Building2,
  RefreshCw,
  Sparkles,
  Layers,
  Clock,
  TrendingUp,
  FileSpreadsheet,
  BarChart3,
  Users,
  ShieldAlert,
} from 'lucide-react'

interface CompanyFundamentalsWorkspaceProps {
  symbol: string
  onSelectSymbol?: (symbol: string) => void
}

export function CompanyFundamentalsWorkspace({
  symbol,
  onSelectSymbol,
}: CompanyFundamentalsWorkspaceProps) {
  const navigate = useNavigate()
  const [fundamentals, setFundamentals] = useState<NormalizedFundamentals | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [refreshing, setRefreshing] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [activeStatementPeriod, setActiveStatementPeriod] = useState<'quarterly' | 'annual'>('quarterly')

  const loadFundamentals = async (isRefresh = false) => {
    if (!symbol) return
    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }
    setError(null)

    try {
      const data = await fetchCompanyFundamentals(symbol, isRefresh)
      setFundamentals(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load fundamental data')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadFundamentals(false)
  }, [symbol])

  if (loading) {
    return (
      <div className="bg-surface-secondary border border-border-primary rounded-xl p-8">
        <LoadingState message={`Fetching financial statements and ratios for ${symbol}...`} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-surface-secondary border border-border-primary rounded-xl p-6">
        <div className="flex items-start gap-3 text-accent-red">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-semibold">Fundamental Data Unavailable</h4>
            <p className="text-xs text-text-muted">{error}</p>
            <button
              onClick={() => loadFundamentals(true)}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-tertiary hover:bg-surface-hover text-xs font-medium text-text-primary transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Fetch</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!fundamentals) {
    return (
      <SectionCard title="Company Fundamentals & Financial Statements">
        <EmptyState
          icon={Building2}
          title="No fundamentals loaded"
          description="Select an active stock quote above to inspect company financial statements, valuation metrics, and peer comparison."
        />
      </SectionCard>
    )
  }

  const { profile } = fundamentals

  return (
    <div className="space-y-6">
      {/* 1. Header Overview & Claude AI Callout */}
      <div className="bg-surface-secondary border border-border-primary rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-text-primary">{profile.companyName}</h2>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-tertiary text-text-muted border border-border-primary">
                {profile.symbol}
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-accent-blue/10 text-accent-blue font-medium">
                {profile.exchange}
              </span>
              {profile.sector && (
                <span className="text-xs px-2 py-0.5 rounded bg-surface-tertiary text-text-secondary">
                  {profile.sector}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted mt-2">
              {profile.marketCap != null && (
                <span>Market Cap: <strong className="text-text-primary">{formatINR(profile.marketCap)}</strong></span>
              )}
              {profile.currentPrice != null && (
                <>
                  <span>•</span>
                  <span>Price: <strong className="text-text-primary">₹{profile.currentPrice.toFixed(2)}</strong></span>
                </>
              )}
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Updated: {new Date(fundamentals.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" />
                Source: {fundamentals.source}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => loadFundamentals(true)}
              disabled={refreshing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-primary bg-surface-tertiary hover:bg-surface-hover text-xs font-medium text-text-primary transition-colors disabled:opacity-50"
              title="Refresh financial data from exchange"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              onClick={() => navigate(`/analysis?symbol=${fundamentals.symbol}&timeframe=1M`)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent-blue hover:bg-accent-blue/90 text-white text-xs font-medium transition-colors shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Analyze with Claude AI</span>
            </button>
          </div>
        </div>

        {/* AI Fundamentals Intelligence banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-accent-blue/10 border border-accent-blue/20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent-blue/20 flex items-center justify-center text-accent-blue shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-text-primary">
                Claude AI Company Fundamentals Research Ready
              </h4>
              <p className="text-[11px] text-text-muted">
                Feed multi-year balance sheets, margins, growth rates, and solvency indicators directly into Claude for deep fundamental risk and quality-of-growth synthesis.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate(`/analysis?symbol=${fundamentals.symbol}&timeframe=1M`)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-surface-primary hover:bg-surface-secondary text-accent-blue text-xs font-medium transition-colors border border-accent-blue/30"
          >
            <Sparkles className="w-3 h-3" />
            <span>Launch Research</span>
          </button>
        </div>
      </div>

      {/* 2. Key Financial Performance Cards */}
      <SectionCard
        title="Key Financial Performance & Growth Rates"
        headerRight={
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-accent-green" />
              Growth YoY / QoQ
            </span>
          </div>
        }
      >
        <FinancialPerformanceCards
          fundamentals={fundamentals}
          period={activeStatementPeriod}
        />
      </SectionCard>

      {/* 3. Valuation & Financial Ratios Grid */}
      <SectionCard
        title="Fundamental Ratios & Solvency Metrics"
        headerRight={
          <span className="text-xs text-text-muted">
            Audited & Calculated Ratios
          </span>
        }
      >
        <FinancialRatiosGrid ratios={fundamentals.ratios} />
      </SectionCard>

      {/* 4. Multi-Period Historical Trends */}
      <SectionCard
        title="Historical Financial Trends & Multi-Year Expansion"
        headerRight={
          <span className="text-xs text-text-muted flex items-center gap-1">
            <BarChart3 className="w-3.5 h-3.5 text-accent-blue" />
            Performance Visualization
          </span>
        }
      >
        <FinancialTrendsChart
          annualData={fundamentals.history.annual}
          quarterlyData={fundamentals.history.quarterly}
        />
      </SectionCard>

      {/* 5. Comprehensive Financial Statements */}
      <SectionCard
        title="Financial Statements (Income, Balance Sheet & Cash Flow)"
        headerRight={
          <span className="text-xs text-text-muted flex items-center gap-1">
            <FileSpreadsheet className="w-3.5 h-3.5 text-accent-blue" />
            Exchange Filings
          </span>
        }
      >
        <FinancialStatementsTable
          fundamentals={fundamentals}
          period={activeStatementPeriod}
          onPeriodChange={setActiveStatementPeriod}
        />
      </SectionCard>

      {/* 6. Sector Peer Comparison */}
      <SectionCard
        title="Sector Peer Comparison & Relative Valuation"
        headerRight={
          <span className="text-xs text-text-muted flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-accent-blue" />
            Industry Benchmarks
          </span>
        }
      >
        <PeerComparisonTable
          currentSymbol={fundamentals.symbol}
          peerData={fundamentals.peers || null}
          onSelectPeer={onSelectSymbol}
        />
      </SectionCard>
    </div>
  )
}
