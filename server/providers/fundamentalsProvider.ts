const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

interface CrumbSession {
  cookie: string;
  crumb: string;
  expiresAt: number;
}

let activeSession: CrumbSession | null = null;
let sessionPromise: Promise<CrumbSession> | null = null;

async function getYahooSession(forceRefresh = false): Promise<CrumbSession> {
  const now = Date.now();
  if (!forceRefresh && activeSession && activeSession.expiresAt > now) {
    return activeSession;
  }

  if (sessionPromise && !forceRefresh) {
    return sessionPromise;
  }

  sessionPromise = (async () => {
    try {
      const cookieRes = await fetch('https://fc.yahoo.com', {
        headers: { 'User-Agent': USER_AGENT },
      });
      const rawCookie = cookieRes.headers.get('set-cookie');
      const cookie = rawCookie?.split(';')[0] || '';

      const crumbRes = await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb', {
        headers: {
          'User-Agent': USER_AGENT,
          Cookie: cookie,
        },
      });

      if (!crumbRes.ok) {
        throw new Error(`Failed to obtain crumb: HTTP ${crumbRes.status}`);
      }

      const crumb = (await crumbRes.text()).trim();
      const session: CrumbSession = {
        cookie,
        crumb,
        expiresAt: now + 3600 * 1000, // 1 hour TTL
      };
      activeSession = session;
      return session;
    } finally {
      sessionPromise = null;
    }
  })();

  return sessionPromise;
}

export function resolveIndianSymbol(inputSymbol: string): { resolvedSymbol: string; cleanSymbol: string; exchange: string } {
  const sym = inputSymbol.trim().toUpperCase();
  if (sym.startsWith('^')) {
    return { resolvedSymbol: sym, cleanSymbol: sym, exchange: 'INDEX' };
  }
  if (sym.endsWith('.BO')) {
    return {
      resolvedSymbol: sym,
      cleanSymbol: sym.replace(/\.BO$/, ''),
      exchange: 'BSE',
    };
  }
  if (sym.endsWith('.NS')) {
    return {
      resolvedSymbol: sym,
      cleanSymbol: sym.replace(/\.NS$/, ''),
      exchange: 'NSE',
    };
  }
  return {
    resolvedSymbol: `${sym}.NS`,
    cleanSymbol: sym,
    exchange: 'NSE',
  };
}

export interface RawYahooQuoteSummary {
  financialData?: any;
  defaultKeyStatistics?: any;
  summaryDetail?: any;
  assetProfile?: any;
  incomeStatementHistory?: any;
  incomeStatementHistoryQuarterly?: any;
  balanceSheetHistory?: any;
  balanceSheetHistoryQuarterly?: any;
  cashflowStatementHistory?: any;
  cashflowStatementHistoryQuarterly?: any;
}

export async function fetchRawQuoteSummary(inputSymbol: string, retryOnAuth = true): Promise<RawYahooQuoteSummary | null> {
  const { resolvedSymbol } = resolveIndianSymbol(inputSymbol);
  try {
    const session = await getYahooSession();
    const modules = [
      'financialData',
      'defaultKeyStatistics',
      'summaryDetail',
      'assetProfile',
      'incomeStatementHistory',
      'incomeStatementHistoryQuarterly',
      'balanceSheetHistory',
      'balanceSheetHistoryQuarterly',
      'cashflowStatementHistory',
      'cashflowStatementHistoryQuarterly',
    ].join(',');

    const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(resolvedSymbol)}?crumb=${encodeURIComponent(
      session.crumb
    )}&modules=${modules}`;

    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Cookie: session.cookie,
      },
    });

    if (res.status === 401 && retryOnAuth) {
      await getYahooSession(true);
      return fetchRawQuoteSummary(inputSymbol, false);
    }

    if (!res.ok) {
      console.warn(`[FundamentalsProvider] Failed quoteSummary for ${resolvedSymbol}: HTTP ${res.status}`);
      return null;
    }

    const json = (await res.json()) as any;
    return json?.quoteSummary?.result?.[0] || null;
  } catch (err) {
    console.error(`[FundamentalsProvider] Error fetching quoteSummary for ${inputSymbol}:`, err);
    return null;
  }
}

export async function fetchRawTimeseries(inputSymbol: string, retryOnAuth = true): Promise<any[] | null> {
  const { resolvedSymbol } = resolveIndianSymbol(inputSymbol);
  try {
    const session = await getYahooSession();
    const types = [
      'annualTotalRevenue',
      'quarterlyTotalRevenue',
      'annualGrossProfit',
      'quarterlyGrossProfit',
      'annualCostOfRevenue',
      'quarterlyCostOfRevenue',
      'annualOperatingExpense',
      'quarterlyOperatingExpense',
      'annualOperatingIncome',
      'quarterlyOperatingIncome',
      'annualNetIncome',
      'quarterlyNetIncome',
      'annualDilutedEPS',
      'quarterlyDilutedEPS',
      'annualTotalAssets',
      'quarterlyTotalAssets',
      'annualTotalLiabilitiesNetMinorityInterest',
      'quarterlyTotalLiabilitiesNetMinorityInterest',
      'annualStockholdersEquity',
      'quarterlyStockholdersEquity',
      'annualTotalDebt',
      'quarterlyTotalDebt',
      'annualCashAndCashEquivalents',
      'quarterlyCashAndCashEquivalents',
      'annualCurrentAssets',
      'quarterlyCurrentAssets',
      'annualCurrentLiabilities',
      'quarterlyCurrentLiabilities',
      'annualOperatingCashFlow',
      'quarterlyOperatingCashFlow',
      'annualCapitalExpenditure',
      'quarterlyCapitalExpenditure',
      'annualFreeCashFlow',
      'quarterlyFreeCashFlow',
      'annualInvestingCashFlow',
      'quarterlyInvestingCashFlow',
      'annualFinancingCashFlow',
      'quarterlyFinancingCashFlow',
    ].join(',');

    // Fetch up to last 5 years
    const period1 = Math.floor(Date.now() / 1000) - 5 * 365 * 86400;
    const period2 = Math.floor(Date.now() / 1000) + 90 * 86400;

    const url = `https://query2.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${encodeURIComponent(
      resolvedSymbol
    )}?crumb=${encodeURIComponent(session.crumb)}&type=${types}&period1=${period1}&period2=${period2}`;

    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Cookie: session.cookie,
      },
    });

    if (res.status === 401 && retryOnAuth) {
      await getYahooSession(true);
      return fetchRawTimeseries(inputSymbol, false);
    }

    if (!res.ok) {
      console.warn(`[FundamentalsProvider] Failed timeseries for ${resolvedSymbol}: HTTP ${res.status}`);
      return null;
    }

    const json = (await res.json()) as any;
    return json?.timeseries?.result || [];
  } catch (err) {
    console.error(`[FundamentalsProvider] Error fetching timeseries for ${inputSymbol}:`, err);
    return null;
  }
}
