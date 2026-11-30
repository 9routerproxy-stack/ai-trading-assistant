import { useState } from 'react'
import type { FinancialRatioItem, RatioCategory } from '@/types'
import { Info, CheckCircle2, Calculator } from 'lucide-react'

interface FinancialRatiosGridProps {
  ratios: Record<RatioCategory, FinancialRatioItem[]>
}

export function FinancialRatiosGrid({ ratios }: FinancialRatiosGridProps) {
  const [activeCategory, setActiveCategory] = useState<RatioCategory | 'all'>('all')

  const categories: { key: RatioCategory | 'all'; label: string }[] = [
    { key: 'all', label: 'All Ratios' },
    { key: 'valuation', label: 'Valuation' },
    { key: 'profitability', label: 'Profitability' },
    { key: 'health', label: 'Financial Health' },
    { key: 'cashflow', label: 'Cash Flow' },
  ]

  const itemsToDisplay: (FinancialRatioItem & { category: RatioCategory })[] = []
  if (activeCategory === 'all') {
    (['valuation', 'profitability', 'health', 'cashflow'] as RatioCategory[]).forEach((cat) => {
      (ratios[cat] || []).forEach((item) => itemsToDisplay.push({ ...item, category: cat }))
    })
  } else {
    (ratios[activeCategory] || []).forEach((item) =>
      itemsToDisplay.push({ ...item, category: activeCategory })
    )
  }

  return (
    <div className="space-y-4">
      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-surface-tertiary/60 border border-border-primary/60">
          {categories.map((c) => (
            <button
              key={c.key}
              onClick={() => setActiveCategory(c.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeCategory === c.key
                  ? 'bg-surface-primary text-text-primary shadow-xs'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-text-muted">
          <span className="flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-accent-blue" />
            Reported
          </span>
          <span className="flex items-center gap-1">
            <Calculator className="w-3 h-3 text-accent-amber" />
            Calculated
          </span>
        </div>
      </div>

      {/* Grid of Ratios */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {itemsToDisplay.map((r, i) => (
          <div
            key={i}
            className="p-3.5 rounded-xl bg-surface-tertiary/20 border border-border-primary/50 hover:border-border-primary transition-colors flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-text-primary">{r.name}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono shrink-0 ${
                    !r.isReported
                      ? 'bg-accent-amber/15 text-accent-amber border border-accent-amber/25'
                      : 'bg-accent-blue/15 text-accent-blue border border-accent-blue/25'
                  }`}
                  title={!r.isReported ? 'Calculated from verified financial statement lines' : 'Reported directly by exchange/provider feed'}
                >
                  {!r.isReported ? 'CALC' : 'REP'}
                </span>
              </div>
              <div className="mt-2.5">
                <span className="text-base font-bold text-text-primary tabular-nums">
                  {r.formatted}
                </span>
              </div>
            </div>

            <div className="mt-2.5 pt-2 border-t border-border-primary/40 text-[10px] text-text-muted flex items-start gap-1">
              <Info className="w-3 h-3 shrink-0 mt-0.5 opacity-60" />
              <span className="leading-tight line-clamp-2" title={r.formula || r.benchmark || ''}>
                {r.formula ? `Formula: ${r.formula}` : r.benchmark ? `Benchmark: ${r.benchmark}` : 'Provider verified figure'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
