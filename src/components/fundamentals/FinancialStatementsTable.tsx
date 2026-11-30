import { useState } from 'react'
import type { NormalizedFundamentals } from '@/types'
import { formatINR } from '@/services/fundamentalsService'
import { FileText, ShieldAlert } from 'lucide-react'

interface FinancialStatementsTableProps {
  fundamentals: NormalizedFundamentals
  period: 'quarterly' | 'annual'
  onPeriodChange: (period: 'quarterly' | 'annual') => void
}

type StatementTab = 'income' | 'balance' | 'cashflow'

export function FinancialStatementsTable({
  fundamentals,
  period,
  onPeriodChange,
}: FinancialStatementsTableProps) {
  const [activeTab, setActiveTab] = useState<StatementTab>('income')

  const incomeItems =
    period === 'annual'
      ? fundamentals.incomeStatement.annual
      : fundamentals.incomeStatement.quarterly

  const balanceItems =
    period === 'annual'
      ? fundamentals.balanceSheet.annual
      : fundamentals.balanceSheet.quarterly

  const cashFlowItems =
    period === 'annual'
      ? fundamentals.cashFlow.annual
      : fundamentals.cashFlow.quarterly

  // Distinct reporting period headers
  const getPeriods = () => {
    if (activeTab === 'income') return incomeItems.map((item) => item.period)
    if (activeTab === 'balance') return balanceItems.map((item) => item.period)
    return cashFlowItems.map((item) => item.period)
  }

  const periods = getPeriods()

  // Define rows per statement type
  interface StatementRow {
    label: string
    isHeader?: boolean
    getValue: (idx: number) => string | number | null
  }

  const incomeRows: StatementRow[] = [
    { label: 'Revenue & Operations', isHeader: true, getValue: () => null },
    {
      label: 'Total Revenue',
      getValue: (i) => formatINR(incomeItems[i]?.totalRevenue),
    },
    {
      label: 'Cost of Revenue',
      getValue: (i) => formatINR(incomeItems[i]?.costOfRevenue),
    },
    {
      label: 'Gross Profit',
      getValue: (i) => formatINR(incomeItems[i]?.grossProfit),
    },
    {
      label: 'Operating Expenses',
      getValue: (i) => formatINR(incomeItems[i]?.operatingExpenses),
    },
    {
      label: 'Operating Profit (EBIT)',
      getValue: (i) => formatINR(incomeItems[i]?.operatingIncome),
    },
    { label: 'Bottom Line & Margins', isHeader: true, getValue: () => null },
    {
      label: 'Net Income / PAT',
      getValue: (i) => formatINR(incomeItems[i]?.netIncome),
    },
    {
      label: 'Diluted EPS',
      getValue: (i) => (incomeItems[i]?.eps != null ? `₹${incomeItems[i].eps.toFixed(2)}` : 'N/A'),
    },
    {
      label: 'EBITDA',
      getValue: (i) => formatINR(incomeItems[i]?.ebitda),
    },
  ]

  const balanceRows: StatementRow[] = [
    { label: 'Assets', isHeader: true, getValue: () => null },
    {
      label: 'Total Assets',
      getValue: (i) => formatINR(balanceItems[i]?.totalAssets),
    },
    {
      label: 'Current Assets',
      getValue: (i) => formatINR(balanceItems[i]?.currentAssets),
    },
    {
      label: 'Cash & Cash Equivalents',
      getValue: (i) => formatINR(balanceItems[i]?.cashAndEquivalents),
    },
    { label: 'Liabilities & Equity', isHeader: true, getValue: () => null },
    {
      label: 'Total Liabilities',
      getValue: (i) => formatINR(balanceItems[i]?.totalLiabilities),
    },
    {
      label: 'Current Liabilities',
      getValue: (i) => formatINR(balanceItems[i]?.currentLiabilities),
    },
    {
      label: 'Total Debt',
      getValue: (i) => formatINR(balanceItems[i]?.totalDebt),
    },
    {
      label: 'Stockholders Equity',
      getValue: (i) => formatINR(balanceItems[i]?.totalEquity),
    },
  ]

  const cashFlowRows: StatementRow[] = [
    { label: 'Cash Flow Activities', isHeader: true, getValue: () => null },
    {
      label: 'Cash Flow from Operations (CFO)',
      getValue: (i) => formatINR(cashFlowItems[i]?.operatingCashFlow),
    },
    {
      label: 'Capital Expenditure (CapEx)',
      getValue: (i) => formatINR(cashFlowItems[i]?.capitalExpenditure),
    },
    {
      label: 'Free Cash Flow (FCF)',
      getValue: (i) => formatINR(cashFlowItems[i]?.freeCashFlow),
    },
    {
      label: 'Cash Flow from Investing',
      getValue: (i) => formatINR(cashFlowItems[i]?.investingCashFlow),
    },
    {
      label: 'Cash Flow from Financing',
      getValue: (i) => formatINR(cashFlowItems[i]?.financingCashFlow),
    },
  ]

  const currentRows =
    activeTab === 'income' ? incomeRows : activeTab === 'balance' ? balanceRows : cashFlowRows

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl bg-surface-tertiary/60 border border-border-primary/60 p-1">
          <button
            onClick={() => setActiveTab('income')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'income'
                ? 'bg-surface-primary text-text-primary shadow-xs'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            Income Statement
          </button>
          <button
            onClick={() => setActiveTab('balance')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'balance'
                ? 'bg-surface-primary text-text-primary shadow-xs'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            Balance Sheet
          </button>
          <button
            onClick={() => setActiveTab('cashflow')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'cashflow'
                ? 'bg-surface-primary text-text-primary shadow-xs'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            Cash Flow
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border-primary/60 p-0.5 bg-surface-tertiary">
            <button
              onClick={() => onPeriodChange('quarterly')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                period === 'quarterly'
                  ? 'bg-surface-primary text-text-primary shadow-xs'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              Quarterly
            </button>
            <button
              onClick={() => onPeriodChange('annual')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                period === 'annual'
                  ? 'bg-surface-primary text-text-primary shadow-xs'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              Annual
            </button>
          </div>
        </div>
      </div>

      {/* Table Container */}
      {periods.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-border-primary bg-surface-primary/40">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border-primary bg-surface-tertiary/40">
                <th className="py-3 px-4 font-semibold text-text-primary min-w-[200px]">
                  Financial Line Item
                </th>
                {periods.map((p, idx) => (
                  <th key={idx} className="py-3 px-4 font-semibold text-text-primary text-right min-w-[130px]">
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-primary/30">
              {currentRows.map((row, rIdx) => {
                if (row.isHeader) {
                  return (
                    <tr key={rIdx} className="bg-surface-tertiary/20">
                      <td
                        colSpan={periods.length + 1}
                        className="py-2 px-4 text-[11px] font-bold text-accent-blue tracking-wider uppercase"
                      >
                        {row.label}
                      </td>
                    </tr>
                  )
                }

                return (
                  <tr key={rIdx} className="hover:bg-surface-tertiary/30 transition-colors">
                    <td className="py-2.5 px-4 font-medium text-text-secondary">
                      {row.label}
                    </td>
                    {periods.map((_, pIdx) => {
                      const val = row.getValue(pIdx)
                      return (
                        <td
                          key={pIdx}
                          className="py-2.5 px-4 text-right tabular-nums text-text-primary"
                        >
                          {val}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-8 text-center rounded-xl bg-surface-tertiary/20 border border-border-primary/40 flex flex-col items-center">
          <ShieldAlert className="w-6 h-6 text-accent-amber mb-2" />
          <h4 className="text-sm font-medium text-text-primary">No statement data available</h4>
          <p className="text-xs text-text-muted mt-1">
            The selected company has no reported {period} {activeTab} records in the exchange filing feed.
          </p>
        </div>
      )}

      {/* Statement Disclaimers */}
      <div className="flex flex-wrap items-center justify-between text-[11px] text-text-muted px-1">
        <span className="flex items-center gap-1">
          <FileText className="w-3.5 h-3.5" />
          Filing Basis: Consolidated Audited/Reviewed Statements (in INR)
        </span>
        <span>Figures in ₹ Crores unless explicitly stated as EPS</span>
      </div>
    </div>
  )
}
