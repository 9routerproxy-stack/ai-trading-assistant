import { TrendingUp, TrendingDown, DollarSign, Activity, Percent, BarChart2 } from 'lucide-react'
import type { NormalizedFundamentals } from '@/types'
import { formatINR, formatPercent } from '@/services/fundamentalsService'

interface FinancialPerformanceCardsProps {
  fundamentals: NormalizedFundamentals
  period: 'quarterly' | 'annual'
}

export function FinancialPerformanceCards({ fundamentals, period }: FinancialPerformanceCardsProps) {
  const latestIncome =
    period === 'annual'
      ? fundamentals.incomeStatement.annual[0]
      : fundamentals.incomeStatement.quarterly[0]

  const latestCF =
    period === 'annual'
      ? fundamentals.cashFlow.annual[0]
      : fundamentals.cashFlow.quarterly[0]

  const growth = fundamentals.growth

  const cards = [
    {
      title: 'Total Revenue',
      value: formatINR(latestIncome?.totalRevenue),
      period: latestIncome?.period || 'N/A',
      growth: growth.revenueGrowthYoY != null ? formatPercent(growth.revenueGrowthYoY) : null,
      growthPositive: (growth.revenueGrowthYoY ?? 0) >= 0,
      subtext: `YoY: ${growth.revenueGrowthYoY != null ? formatPercent(growth.revenueGrowthYoY) : 'N/A'} | QoQ: ${growth.revenueGrowthQoQ != null ? formatPercent(growth.revenueGrowthQoQ) : 'N/A'}`,
      icon: DollarSign,
      color: 'blue',
    },
    {
      title: 'Net Profit',
      value: formatINR(latestIncome?.netIncome),
      period: latestIncome?.period || 'N/A',
      growth: growth.netIncomeGrowthYoY != null ? formatPercent(growth.netIncomeGrowthYoY) : null,
      growthPositive: (growth.netIncomeGrowthYoY ?? 0) >= 0,
      subtext: `YoY: ${growth.netIncomeGrowthYoY != null ? formatPercent(growth.netIncomeGrowthYoY) : 'N/A'} | QoQ: ${growth.netIncomeGrowthQoQ != null ? formatPercent(growth.netIncomeGrowthQoQ) : 'N/A'}`,
      icon: TrendingUp,
      color: 'green',
    },
    {
      title: 'Operating Profit (EBIT)',
      value: formatINR(latestIncome?.operatingIncome),
      period: latestIncome?.period || 'N/A',
      growth: null,
      growthPositive: true,
      subtext: latestIncome?.totalRevenue && latestIncome?.operatingIncome
        ? `Operating Margin: ${((latestIncome.operatingIncome / latestIncome.totalRevenue) * 100).toFixed(2)}%`
        : 'Reported EBIT',
      icon: Activity,
      color: 'amber',
    },
    {
      title: 'Earnings Per Share (EPS)',
      value: latestIncome?.eps != null ? `₹${latestIncome.eps.toFixed(2)}` : 'N/A',
      period: latestIncome?.period || 'N/A',
      growth: growth.epsGrowthYoY != null ? formatPercent(growth.epsGrowthYoY) : null,
      growthPositive: (growth.epsGrowthYoY ?? 0) >= 0,
      subtext: `Reported Diluted EPS (${period})`,
      icon: Percent,
      color: 'purple',
    },
    {
      title: 'Gross Profit',
      value: formatINR(latestIncome?.grossProfit),
      period: latestIncome?.period || 'N/A',
      growth: null,
      growthPositive: true,
      subtext: latestIncome?.totalRevenue && latestIncome?.grossProfit
        ? `Gross Margin: ${((latestIncome.grossProfit / latestIncome.totalRevenue) * 100).toFixed(2)}%`
        : 'Reported Gross Profit',
      icon: BarChart2,
      color: 'blue',
    },
    {
      title: 'Free Cash Flow',
      value: formatINR(latestCF?.freeCashFlow),
      period: latestCF?.period || 'N/A',
      growth: null,
      growthPositive: (latestCF?.freeCashFlow ?? 0) >= 0,
      subtext: latestCF?.operatingCashFlow != null
        ? `Op Cash Flow: ${formatINR(latestCF.operatingCashFlow)}`
        : 'Operating Cash Flow minus CapEx',
      icon: TrendingDown,
      color: 'green',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {cards.map((c, i) => {
        const Icon = c.icon
        return (
          <div
            key={i}
            className="p-4 rounded-xl bg-surface-tertiary/20 border border-border-primary/60 hover:border-border-primary transition-colors flex flex-col justify-between"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs text-text-muted font-medium block">{c.title}</span>
                <span className="text-[11px] text-text-muted/70 block mt-0.5">
                  Period: {c.period}
                </span>
              </div>
              <div className="w-7 h-7 rounded-lg bg-surface-tertiary flex items-center justify-center text-text-secondary">
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="mt-3">
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold text-text-primary tabular-nums">
                  {c.value}
                </span>
                {c.growth && (
                  <span
                    className={`text-[11px] font-semibold flex items-center gap-0.5 ${
                      c.growthPositive ? 'text-accent-green' : 'text-accent-red'
                    }`}
                  >
                    {c.growthPositive ? (
                      <TrendingUp className="w-3 h-3 inline" />
                    ) : (
                      <TrendingDown className="w-3 h-3 inline" />
                    )}
                    {c.growth}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-text-muted mt-1 leading-relaxed">
                {c.subtext}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
