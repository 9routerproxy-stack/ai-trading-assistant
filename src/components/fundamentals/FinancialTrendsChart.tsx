import { useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  Line,
  ComposedChart,
} from 'recharts'
import type { HistoricalFinancialPoint } from '@/types'
import { formatINR } from '@/services/fundamentalsService'
import { TrendingUp } from 'lucide-react'

interface FinancialTrendsChartProps {
  annualData: HistoricalFinancialPoint[]
  quarterlyData: HistoricalFinancialPoint[]
}

type ChartMetric = 'revenue_profit' | 'margins' | 'debt_cash' | 'cashflow'

export function FinancialTrendsChart({
  annualData,
  quarterlyData,
}: FinancialTrendsChartProps) {
  const [period, setPeriod] = useState<'quarterly' | 'annual'>('annual')
  const [metric, setMetric] = useState<ChartMetric>('revenue_profit')

  const rawData = period === 'annual' ? annualData : quarterlyData
  // Reverse so older periods are on the left, newest on the right
  const chartData = [...rawData].reverse().map((d) => ({
    period: d.period,
    revenueCr: d.revenue != null ? Number((d.revenue / 1e7).toFixed(1)) : null,
    netIncomeCr: d.netIncome != null ? Number((d.netIncome / 1e7).toFixed(1)) : null,
    operatingIncomeCr: d.operatingIncome != null ? Number((d.operatingIncome / 1e7).toFixed(1)) : null,
    operatingMargin: d.operatingMargin,
    netMargin: d.netMargin,
    debtCr: d.totalDebt != null ? Number((d.totalDebt / 1e7).toFixed(1)) : null,
    cashCr: d.cashAndEquivalents != null ? Number((d.cashAndEquivalents / 1e7).toFixed(1)) : null,
    operatingCashFlowCr: d.operatingCashFlow != null ? Number((d.operatingCashFlow / 1e7).toFixed(1)) : null,
    freeCashFlowCr: d.freeCashFlow != null ? Number((d.freeCashFlow / 1e7).toFixed(1)) : null,
    rawRevenue: d.revenue,
    rawNetIncome: d.netIncome,
  }))

  const metrics: { key: ChartMetric; label: string }[] = [
    { key: 'revenue_profit', label: 'Revenue & Net Profit' },
    { key: 'margins', label: 'Profit Margins (%)' },
    { key: 'debt_cash', label: 'Debt vs Cash Reserves' },
    { key: 'cashflow', label: 'Operating & Free Cash Flow' },
  ]

  return (
    <div className="space-y-4">
      {/* Chart Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Metric Selector Pills */}
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-surface-tertiary/60 border border-border-primary/60">
          {metrics.map((m) => (
            <button
              key={m.key}
              onClick={() => setMetric(m.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                metric === m.key
                  ? 'bg-surface-primary text-text-primary shadow-xs'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Period Selector */}
        <div className="flex rounded-lg border border-border-primary/60 p-0.5 bg-surface-tertiary">
          <button
            onClick={() => setPeriod('annual')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
              period === 'annual'
                ? 'bg-surface-primary text-text-primary shadow-xs'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            Multi-Year (Annual)
          </button>
          <button
            onClick={() => setPeriod('quarterly')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
              period === 'quarterly'
                ? 'bg-surface-primary text-text-primary shadow-xs'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            Quarterly (QoQ)
          </button>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="p-4 rounded-xl bg-surface-primary/30 border border-border-primary">
        {chartData.length > 0 ? (
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {metric === 'margins' ? (
                <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2f42" vertical={false} />
                  <XAxis dataKey="period" tick={{ fill: '#6b7280', fontSize: 11 }} />
                  <YAxis
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    unit="%"
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload
                        return (
                          <div className="bg-[#1e2231] border border-[#2a2f42] rounded-lg p-2.5 text-xs text-[#e8eaf0] shadow-xl">
                            <p className="font-semibold mb-1 text-text-primary">{d.period}</p>
                            <p className="text-accent-blue">Operating Margin: {d.operatingMargin != null ? `${d.operatingMargin}%` : 'N/A'}</p>
                            <p className="text-accent-green">Net Margin: {d.netMargin != null ? `${d.netMargin}%` : 'N/A'}</p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                  <Line
                    type="monotone"
                    dataKey="operatingMargin"
                    name="Operating Margin %"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ r: 4, fill: '#3b82f6' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="netMargin"
                    name="Net Margin %"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ r: 4, fill: '#10b981' }}
                  />
                </ComposedChart>
              ) : metric === 'debt_cash' ? (
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2f42" vertical={false} />
                  <XAxis dataKey="period" tick={{ fill: '#6b7280', fontSize: 11 }} />
                  <YAxis
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    tickFormatter={(val) => `₹${val} Cr`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload
                        return (
                          <div className="bg-[#1e2231] border border-[#2a2f42] rounded-lg p-2.5 text-xs text-[#e8eaf0] shadow-xl">
                            <p className="font-semibold mb-1 text-text-primary">{d.period}</p>
                            <p className="text-accent-red">Total Debt: {d.debtCr != null ? `₹${d.debtCr.toLocaleString('en-IN')} Cr` : 'N/A'}</p>
                            <p className="text-accent-blue">Cash & Reserves: {d.cashCr != null ? `₹${d.cashCr.toLocaleString('en-IN')} Cr` : 'N/A'}</p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                  <Bar dataKey="debtCr" name="Total Debt (₹ Cr)" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="cashCr" name="Cash & Equivalents (₹ Cr)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : metric === 'cashflow' ? (
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2f42" vertical={false} />
                  <XAxis dataKey="period" tick={{ fill: '#6b7280', fontSize: 11 }} />
                  <YAxis
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    tickFormatter={(val) => `₹${val} Cr`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload
                        return (
                          <div className="bg-[#1e2231] border border-[#2a2f42] rounded-lg p-2.5 text-xs text-[#e8eaf0] shadow-xl">
                            <p className="font-semibold mb-1 text-text-primary">{d.period}</p>
                            <p className="text-accent-green">Operating Cash Flow: {d.operatingCashFlowCr != null ? `₹${d.operatingCashFlowCr.toLocaleString('en-IN')} Cr` : 'N/A'}</p>
                            <p className="text-accent-blue">Free Cash Flow: {d.freeCashFlowCr != null ? `₹${d.freeCashFlowCr.toLocaleString('en-IN')} Cr` : 'N/A'}</p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                  <Bar dataKey="operatingCashFlowCr" name="Op Cash Flow (₹ Cr)" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="freeCashFlowCr" name="Free Cash Flow (₹ Cr)" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2f42" vertical={false} />
                  <XAxis dataKey="period" tick={{ fill: '#6b7280', fontSize: 11 }} />
                  <YAxis
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    tickFormatter={(val) => `₹${val} Cr`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload
                        return (
                          <div className="bg-[#1e2231] border border-[#2a2f42] rounded-lg p-2.5 text-xs text-[#e8eaf0] shadow-xl">
                            <p className="font-semibold mb-1 text-text-primary">{d.period}</p>
                            <p className="text-accent-blue">Revenue: {formatINR(d.rawRevenue)}</p>
                            <p className="text-accent-green">Net Income: {formatINR(d.rawNetIncome)}</p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                  <Bar dataKey="revenueCr" name="Total Revenue (₹ Cr)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="netIncomeCr" name="Net Profit (₹ Cr)" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-12 text-center text-text-muted text-xs">
            No historical trend points available for the selected period.
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
        <TrendingUp className="w-3.5 h-3.5 text-accent-blue" />
        <span>Inspect multi-year expansion or contraction to spot margin trends, leverage buildup, and earnings quality.</span>
      </div>
    </div>
  )
}
