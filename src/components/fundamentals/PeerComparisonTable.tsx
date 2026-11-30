import type { PeerComparisonData } from '@/types'
import { formatINR, formatPercent, formatRatio } from '@/services/fundamentalsService'
import { Users, Info, ArrowRight } from 'lucide-react'

interface PeerComparisonTableProps {
  currentSymbol: string
  peerData: PeerComparisonData | null
  onSelectPeer?: (symbol: string) => void
}

export function PeerComparisonTable({
  currentSymbol,
  peerData,
  onSelectPeer,
}: PeerComparisonTableProps) {
  if (!peerData || !peerData.peers || peerData.peers.length === 0) {
    return (
      <div className="p-6 text-center rounded-xl bg-surface-tertiary/20 border border-border-primary/50 flex flex-col items-center">
        <Users className="w-6 h-6 text-text-muted mb-2" />
        <h4 className="text-sm font-medium text-text-primary">No Sector Peer Data Available</h4>
        <p className="text-xs text-text-muted mt-1 max-w-md">
          Peer group comparison is currently mapped for major Indian benchmark sectors (Technology, Financial Services, Energy, FMCG, Healthcare, Cyclicals).
        </p>
      </div>
    )
  }

  const cleanCurrent = currentSymbol.trim().toUpperCase().replace('.NS', '').replace('.BO', '')

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-accent-blue/10 text-accent-blue font-medium">
            Sector: {peerData.sector}
          </span>
          <span className="text-xs text-text-muted">
            {peerData.peers.length} Sector Peers Compared
          </span>
        </div>
        <span className="text-[11px] text-text-muted">
          All peer metrics verified from exchange filings
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border-primary bg-surface-primary/40">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border-primary bg-surface-tertiary/40">
              <th className="py-3 px-4 font-semibold text-text-primary min-w-[150px]">
                Company / Peer
              </th>
              <th className="py-3 px-3 font-semibold text-text-primary text-right min-w-[110px]">
                Market Cap
              </th>
              <th className="py-3 px-3 font-semibold text-text-primary text-right min-w-[80px]">
                P/E Ratio
              </th>
              <th className="py-3 px-3 font-semibold text-text-primary text-right min-w-[80px]">
                P/B Ratio
              </th>
              <th className="py-3 px-3 font-semibold text-text-primary text-right min-w-[90px]">
                Net Margin
              </th>
              <th className="py-3 px-3 font-semibold text-text-primary text-right min-w-[80px]">
                ROE
              </th>
              <th className="py-3 px-3 font-semibold text-text-primary text-right min-w-[100px]">
                Debt/Equity
              </th>
              {onSelectPeer && (
                <th className="py-3 px-3 font-semibold text-text-primary text-center w-[70px]">
                  Action
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-primary/30">
            {peerData.peers.map((p, idx) => {
              const isSelected = p.symbol === cleanCurrent
              return (
                <tr
                  key={idx}
                  className={`transition-colors ${
                    isSelected
                      ? 'bg-accent-blue/10 font-medium'
                      : 'hover:bg-surface-tertiary/30'
                  }`}
                >
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-text-primary">{p.symbol}</span>
                      {isSelected && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-accent-blue text-white font-medium">
                          Active
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-text-muted truncate block max-w-[140px]">
                      {p.companyName}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-text-primary">
                    {formatINR(p.marketCap)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-text-primary">
                    {formatRatio(p.peRatio)}x
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-text-primary">
                    {formatRatio(p.pbRatio)}x
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-text-primary">
                    {formatPercent(p.netMargin)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-text-primary">
                    {formatPercent(p.roe)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-text-primary">
                    {p.debtToEquity != null ? `${p.debtToEquity.toFixed(2)}x` : 'N/A'}
                  </td>
                  {onSelectPeer && (
                    <td className="py-2.5 px-3 text-center">
                      {!isSelected ? (
                        <button
                          onClick={() => onSelectPeer(p.symbol)}
                          className="p-1 rounded hover:bg-surface-tertiary text-text-muted hover:text-accent-blue transition-colors"
                          title={`Switch research to ${p.symbol}`}
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-[10px] text-accent-blue">•</span>
                      )}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-1 text-[11px] text-text-muted">
        <Info className="w-3.5 h-3.5 shrink-0" />
        <span>
          Note: Sector comparisons should be evaluated in context of business model variations and capital structure differences.
        </span>
      </div>
    </div>
  )
}
