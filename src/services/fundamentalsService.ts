import type {
  NormalizedFundamentals,
  FinancialRatioItem,
  RatioCategory,
  HistoricalFinancialPoint,
  PeerComparisonData,
} from '@/types';

const API_BASE = import.meta.env.VITE_API_URL || '';

export async function fetchCompanyFundamentals(
  symbol: string,
  refresh = false
): Promise<NormalizedFundamentals> {
  const cleanSymbol = symbol.trim().toUpperCase();
  const url = `${API_BASE}/api/stocks/${encodeURIComponent(cleanSymbol)}/fundamentals${refresh ? '?refresh=true' : ''}`;

  const res = await fetch(url);
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.error || `Failed to fetch fundamentals: HTTP ${res.status}`);
  }

  const json = await res.json();
  return json.data;
}

export async function fetchCompanyFinancials(
  symbol: string,
  period: 'quarterly' | 'annual' = 'quarterly',
  refresh = false
) {
  const cleanSymbol = symbol.trim().toUpperCase();
  const url = `${API_BASE}/api/stocks/${encodeURIComponent(cleanSymbol)}/financials?period=${period}${refresh ? '&refresh=true' : ''}`;

  const res = await fetch(url);
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.error || `Failed to fetch financials: HTTP ${res.status}`);
  }

  const json = await res.json();
  return json.data;
}

export async function fetchCompanyRatios(
  symbol: string,
  refresh = false
): Promise<Record<RatioCategory, FinancialRatioItem[]>> {
  const cleanSymbol = symbol.trim().toUpperCase();
  const url = `${API_BASE}/api/stocks/${encodeURIComponent(cleanSymbol)}/ratios${refresh ? '?refresh=true' : ''}`;

  const res = await fetch(url);
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.error || `Failed to fetch ratios: HTTP ${res.status}`);
  }

  const json = await res.json();
  return json.data;
}

export async function fetchCompanyHistory(
  symbol: string,
  period: 'quarterly' | 'annual' = 'quarterly',
  refresh = false
): Promise<HistoricalFinancialPoint[]> {
  const cleanSymbol = symbol.trim().toUpperCase();
  const url = `${API_BASE}/api/stocks/${encodeURIComponent(cleanSymbol)}/financial-history?period=${period}${refresh ? '&refresh=true' : ''}`;

  const res = await fetch(url);
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.error || `Failed to fetch financial history: HTTP ${res.status}`);
  }

  const json = await res.json();
  return json.data;
}

export async function fetchCompanyPeers(
  symbol: string,
  refresh = false
): Promise<PeerComparisonData | null> {
  const cleanSymbol = symbol.trim().toUpperCase();
  const url = `${API_BASE}/api/stocks/${encodeURIComponent(cleanSymbol)}/peers${refresh ? '?refresh=true' : ''}`;

  const res = await fetch(url);
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.error || `Failed to fetch peers: HTTP ${res.status}`);
  }

  const json = await res.json();
  return json.data;
}

export function formatINR(val: number | null | undefined): string {
  if (val == null || isNaN(val)) return 'N/A';
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';

  if (abs >= 1e7) {
    const cr = abs / 1e7;
    if (cr >= 100000) {
      return `${sign}₹${(cr / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} Lakh Cr`;
    }
    return `${sign}₹${cr.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`;
  }

  if (abs >= 1e5) {
    const lakh = abs / 1e5;
    return `${sign}₹${lakh.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Lakh`;
  }

  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function formatPercent(val: number | null | undefined, isDecimalFraction = true): string {
  if (val == null || isNaN(val)) return 'N/A';
  const percentage = isDecimalFraction ? val * 100 : val;
  const sign = percentage > 0 ? '+' : '';
  return `${sign}${percentage.toFixed(2)}%`;
}

export function formatRatio(val: number | null | undefined, decimals = 2): string {
  if (val == null || isNaN(val)) return 'N/A';
  return val.toFixed(decimals);
}
