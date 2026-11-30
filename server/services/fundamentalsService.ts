import {
  fetchRawQuoteSummary,
  fetchRawTimeseries,
  resolveIndianSymbol,
} from '../providers/fundamentalsProvider.js';
import { fetchStockQuote } from '../providers/marketDataProvider.js';
import { memoryCache } from '../cache.js';
import type {
  NormalizedFundamentals,
  CompanyProfile,
  FinancialRatioItem,
  RatioCategory,
  GrowthMetrics,
  IncomeStatementItem,
  BalanceSheetItem,
  CashFlowItem,
  HistoricalFinancialPoint,
  PeerComparisonItem,
  PeerComparisonData,
} from '../types.js';

// Sector Peer Groups for Indian NSE/BSE Equities
const SECTOR_PEER_GROUPS: Record<string, string[]> = {
  Technology: ['TCS', 'INFY', 'WIPRO', 'HCLTECH', 'TECHM', 'LTIM'],
  'Financial Services': ['HDFCBANK', 'ICICIBANK', 'SBIN', 'KOTAKBANK', 'AXISBANK'],
  Energy: ['RELIANCE', 'ONGC', 'BPCL', 'IOC', 'GAIL'],
  'Consumer Defensive': ['HINDUNILVR', 'ITC', 'NESTLEIND', 'BRITANNIA', 'TATACONSUM'],
  'Consumer Cyclical': ['MARUTI', 'TMPV', 'M&M', 'BAJAJ-AUTO', 'TITAN'],
  Healthcare: ['SUNPHARMA', 'DRREDDY', 'CIPLA', 'DIVISLAB', 'APOLLOHOSP'],
  BasicMaterials: ['TATASTEEL', 'JSWSTEEL', 'HINDALCO', 'VEDL', 'GRASIM'],
  Industrials: ['LT', 'ADANIPORTS', 'SIEMENS', 'ABB', 'HAL'],
  Utilities: ['NTPC', 'POWERGRID', 'TATAPOWER', 'ADANIGREEN'],
  CommunicationServices: ['BHARTIARTL', 'TATACOMM'],
};

const inFlightFundamentals = new Map<string, Promise<NormalizedFundamentals | null>>();

export function formatINR(val: number | null | undefined): string {
  if (val == null || isNaN(val)) return 'N/A';
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';

  // 1 Crore = 10,000,000 (10^7)
  if (abs >= 1e7) {
    const cr = abs / 1e7;
    if (cr >= 100000) {
      // Lakh Crores
      return `${sign}₹${(cr / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} Lakh Cr`;
    }
    return `${sign}₹${cr.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`;
  }

  // 1 Lakh = 100,000 (10^5)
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

export function formatRatioNumber(val: number | null | undefined, decimals = 2): string {
  if (val == null || isNaN(val)) return 'N/A';
  return val.toFixed(decimals);
}

export function calculateGrowth(
  current: number | null | undefined,
  previous: number | null | undefined
): { growthPercent: number | null; description: string } {
  if (current == null || previous == null || isNaN(current) || isNaN(previous)) {
    return { growthPercent: null, description: 'Insufficient data' };
  }

  // Zero denominator handling
  if (previous === 0) {
    if (current === 0) return { growthPercent: 0, description: 'Unchanged at zero' };
    return {
      growthPercent: null,
      description: current > 0 ? 'Turned positive from zero base' : 'Turned negative from zero base',
    };
  }

  // Negative base handling (loss to profit, loss widening/narrowing)
  if (previous < 0 && current > 0) {
    return {
      growthPercent: null,
      description: 'Turned Profitable (improved from net loss)',
    };
  }

  if (previous < 0 && current < 0) {
    if (current < previous) {
      return { growthPercent: null, description: 'Loss widened' };
    }
    return { growthPercent: null, description: 'Loss narrowed' };
  }

  if (previous > 0 && current < 0) {
    return {
      growthPercent: null,
      description: 'Turned to Net Loss',
    };
  }

  // Normal positive base growth calculation
  const growth = Math.round(((current - previous) / previous) * 10000) / 100;
  const sign = growth >= 0 ? '+' : '';
  return {
    growthPercent: growth,
    description: `${sign}${growth.toFixed(2)}% YoY/QoQ`,
  };
}

function extractTimeseriesMap(timeseriesList: any[]): Map<string, Map<string, number>> {
  // Map of date -> Map of metricType -> numericValue
  const map = new Map<string, Map<string, number>>();
  if (!Array.isArray(timeseriesList)) return map;

  for (const item of timeseriesList) {
    const metricType = item?.meta?.type?.[0];
    if (!metricType) continue;

    const points = item[metricType];
    if (!Array.isArray(points)) continue;

    for (const pt of points) {
      const date = pt.asOfDate;
      const val = pt.reportedValue?.raw ?? pt.dataValue;
      if (!date || val == null || isNaN(val)) continue;

      if (!map.has(date)) {
        map.set(date, new Map<string, number>());
      }
      map.get(date)!.set(metricType, val);
    }
  }

  return map;
}

export async function getCompanyFundamentals(
  inputSymbol: string,
  refresh = false
): Promise<NormalizedFundamentals | null> {
  const { cleanSymbol, exchange } = resolveIndianSymbol(inputSymbol);
  const cacheKey = `fundamentals:${cleanSymbol}`;

  if (!refresh) {
    const cached = memoryCache.get<NormalizedFundamentals>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const existingInFlight = inFlightFundamentals.get(cleanSymbol);
  if (existingInFlight && !refresh) {
    return existingInFlight;
  }

  const task = (async (): Promise<NormalizedFundamentals | null> => {
    try {
      // Fetch quoteSummary, timeseries, and live quote concurrently
      const [quoteSummary, timeseriesList, liveQuote] = await Promise.all([
        fetchRawQuoteSummary(inputSymbol),
        fetchRawTimeseries(inputSymbol),
        fetchStockQuote(inputSymbol),
      ]);

      if (!quoteSummary && (!timeseriesList || timeseriesList.length === 0)) {
        return null;
      }

      const fd = quoteSummary?.financialData || {};
      const ks = quoteSummary?.defaultKeyStatistics || {};
      const sd = quoteSummary?.summaryDetail || {};
      const ap = quoteSummary?.assetProfile || {};

      // 1. Company Profile
      const companyName = liveQuote?.companyName || cleanSymbol;
      const currentPrice = liveQuote?.price ?? fd.currentPrice?.raw ?? null;
      const marketCap = sd.marketCap?.raw ?? ks.enterpriseValue?.raw ?? null;

      const profile: CompanyProfile = {
        symbol: cleanSymbol,
        companyName,
        exchange,
        sector: ap.sector || null,
        industry: ap.industry || null,
        website: ap.website || null,
        description: ap.longBusinessSummary || null,
        employees: ap.fullTimeEmployees || null,
        country: ap.country || 'India',
        currency: fd.financialCurrency || 'INR',
        marketCap,
        currentPrice,
      };

      // 2. Financial Statements & History from Timeseries
      const timeseriesMap = extractTimeseriesMap(timeseriesList || []);
      const allDates = Array.from(timeseriesMap.keys()).sort((a, b) => b.localeCompare(a)); // Descending

      const quarterlyIncome: IncomeStatementItem[] = [];
      const annualIncome: IncomeStatementItem[] = [];
      const quarterlyBalance: BalanceSheetItem[] = [];
      const annualBalance: BalanceSheetItem[] = [];
      const quarterlyCashFlow: CashFlowItem[] = [];
      const annualCashFlow: CashFlowItem[] = [];
      const quarterlyHistory: HistoricalFinancialPoint[] = [];
      const annualHistory: HistoricalFinancialPoint[] = [];

      for (const date of allDates) {
        const metrics = timeseriesMap.get(date)!;

        // Check if date has quarterly or annual metrics
        const isQuarterly = Array.from(metrics.keys()).some((k) => k.startsWith('quarterly'));
        const isAnnual = Array.from(metrics.keys()).some((k) => k.startsWith('annual'));

        // Income Statement
        if (isQuarterly && (metrics.has('quarterlyTotalRevenue') || metrics.has('quarterlyNetIncome'))) {
          const rev = metrics.get('quarterlyTotalRevenue') ?? null;
          const opInc = metrics.get('quarterlyOperatingIncome') ?? null;
          const netInc = metrics.get('quarterlyNetIncome') ?? null;
          const grossProfit = metrics.get('quarterlyGrossProfit') ?? null;
          const costOfRev = metrics.get('quarterlyCostOfRevenue') ?? null;
          const opExp = metrics.get('quarterlyOperatingExpense') ?? null;
          const eps = metrics.get('quarterlyDilutedEPS') ?? null;

          quarterlyIncome.push({
            period: date,
            periodType: '3M',
            totalRevenue: rev,
            costOfRevenue: costOfRev,
            grossProfit,
            operatingExpenses: opExp,
            operatingIncome: opInc,
            netIncome: netInc,
            eps,
            ebitda: null,
          });

          const opMargin = rev && opInc ? Math.round((opInc / rev) * 10000) / 100 : null;
          const netMargin = rev && netInc ? Math.round((netInc / rev) * 10000) / 100 : null;

          quarterlyHistory.push({
            period: date,
            periodType: '3M',
            revenue: rev,
            netIncome: netInc,
            operatingIncome: opInc,
            operatingMargin: opMargin,
            netMargin: netMargin,
            totalDebt: metrics.get('quarterlyTotalDebt') ?? null,
            cashAndEquivalents: metrics.get('quarterlyCashAndCashEquivalents') ?? null,
            operatingCashFlow: metrics.get('quarterlyOperatingCashFlow') ?? null,
            freeCashFlow: metrics.get('quarterlyFreeCashFlow') ?? null,
            eps,
          });
        }

        if (isAnnual && (metrics.has('annualTotalRevenue') || metrics.has('annualNetIncome'))) {
          const rev = metrics.get('annualTotalRevenue') ?? null;
          const opInc = metrics.get('annualOperatingIncome') ?? null;
          const netInc = metrics.get('annualNetIncome') ?? null;
          const grossProfit = metrics.get('annualGrossProfit') ?? null;
          const costOfRev = metrics.get('annualCostOfRevenue') ?? null;
          const opExp = metrics.get('annualOperatingExpense') ?? null;
          const eps = metrics.get('annualDilutedEPS') ?? null;

          annualIncome.push({
            period: date,
            periodType: '12M',
            totalRevenue: rev,
            costOfRevenue: costOfRev,
            grossProfit,
            operatingExpenses: opExp,
            operatingIncome: opInc,
            netIncome: netInc,
            eps,
            ebitda: null,
          });

          const opMargin = rev && opInc ? Math.round((opInc / rev) * 10000) / 100 : null;
          const netMargin = rev && netInc ? Math.round((netInc / rev) * 10000) / 100 : null;

          annualHistory.push({
            period: date,
            periodType: '12M',
            revenue: rev,
            netIncome: netInc,
            operatingIncome: opInc,
            operatingMargin: opMargin,
            netMargin: netMargin,
            totalDebt: metrics.get('annualTotalDebt') ?? null,
            cashAndEquivalents: metrics.get('annualCashAndCashEquivalents') ?? null,
            operatingCashFlow: metrics.get('annualOperatingCashFlow') ?? null,
            freeCashFlow: metrics.get('annualFreeCashFlow') ?? null,
            eps,
          });
        }

        // Balance Sheet
        if (isQuarterly && (metrics.has('quarterlyTotalAssets') || metrics.has('quarterlyStockholdersEquity') || metrics.has('quarterlyTotalDebt'))) {
          quarterlyBalance.push({
            period: date,
            periodType: '3M',
            totalAssets: metrics.get('quarterlyTotalAssets') ?? null,
            totalLiabilities: metrics.get('quarterlyTotalLiabilitiesNetMinorityInterest') ?? null,
            totalEquity: metrics.get('quarterlyStockholdersEquity') ?? null,
            totalDebt: metrics.get('quarterlyTotalDebt') ?? null,
            cashAndEquivalents: metrics.get('quarterlyCashAndCashEquivalents') ?? null,
            currentAssets: metrics.get('quarterlyCurrentAssets') ?? null,
            currentLiabilities: metrics.get('quarterlyCurrentLiabilities') ?? null,
          });
        }

        if (isAnnual && (metrics.has('annualTotalAssets') || metrics.has('annualStockholdersEquity') || metrics.has('annualTotalDebt'))) {
          annualBalance.push({
            period: date,
            periodType: '12M',
            totalAssets: metrics.get('annualTotalAssets') ?? null,
            totalLiabilities: metrics.get('annualTotalLiabilitiesNetMinorityInterest') ?? null,
            totalEquity: metrics.get('annualStockholdersEquity') ?? null,
            totalDebt: metrics.get('annualTotalDebt') ?? null,
            cashAndEquivalents: metrics.get('annualCashAndCashEquivalents') ?? null,
            currentAssets: metrics.get('annualCurrentAssets') ?? null,
            currentLiabilities: metrics.get('annualCurrentLiabilities') ?? null,
          });
        }

        // Cash Flow
        if (isQuarterly && (metrics.has('quarterlyOperatingCashFlow') || metrics.has('quarterlyFreeCashFlow'))) {
          quarterlyCashFlow.push({
            period: date,
            periodType: '3M',
            operatingCashFlow: metrics.get('quarterlyOperatingCashFlow') ?? null,
            investingCashFlow: metrics.get('quarterlyInvestingCashFlow') ?? null,
            financingCashFlow: metrics.get('quarterlyFinancingCashFlow') ?? null,
            capitalExpenditure: metrics.get('quarterlyCapitalExpenditure') ?? null,
            freeCashFlow: metrics.get('quarterlyFreeCashFlow') ?? null,
          });
        }

        if (isAnnual && (metrics.has('annualOperatingCashFlow') || metrics.has('annualFreeCashFlow') || metrics.has('annualCapitalExpenditure'))) {
          annualCashFlow.push({
            period: date,
            periodType: '12M',
            operatingCashFlow: metrics.get('annualOperatingCashFlow') ?? null,
            investingCashFlow: metrics.get('annualInvestingCashFlow') ?? null,
            financingCashFlow: metrics.get('annualFinancingCashFlow') ?? null,
            capitalExpenditure: metrics.get('annualCapitalExpenditure') ?? null,
            freeCashFlow: metrics.get('annualFreeCashFlow') ?? null,
          });
        }
      }

      // Fallback: If quarterly or annual statements from timeseries are missing, use quoteSummary history modules
      if (annualIncome.length === 0 && quoteSummary?.incomeStatementHistory?.incomeStatementHistory) {
        for (const item of quoteSummary.incomeStatementHistory.incomeStatementHistory) {
          if (item?.endDate?.fmt) {
            annualIncome.push({
              period: item.endDate.fmt,
              periodType: '12M',
              totalRevenue: item.totalRevenue?.raw ?? null,
              costOfRevenue: item.costOfRevenue?.raw ?? null,
              grossProfit: item.grossProfit?.raw ?? null,
              operatingExpenses: item.totalOperatingExpenses?.raw ?? null,
              operatingIncome: item.operatingIncome?.raw ?? null,
              netIncome: item.netIncome?.raw ?? null,
              eps: null,
              ebitda: null,
            });
          }
        }
      }

      if (quarterlyIncome.length === 0 && quoteSummary?.incomeStatementHistoryQuarterly?.incomeStatementHistory) {
        for (const item of quoteSummary.incomeStatementHistoryQuarterly.incomeStatementHistory) {
          if (item?.endDate?.fmt) {
            quarterlyIncome.push({
              period: item.endDate.fmt,
              periodType: '3M',
              totalRevenue: item.totalRevenue?.raw ?? null,
              costOfRevenue: item.costOfRevenue?.raw ?? null,
              grossProfit: item.grossProfit?.raw ?? null,
              operatingExpenses: item.totalOperatingExpenses?.raw ?? null,
              operatingIncome: item.operatingIncome?.raw ?? null,
              netIncome: item.netIncome?.raw ?? null,
              eps: null,
              ebitda: null,
            });
          }
        }
      }

      // 3. Growth Metrics Calculation
      let revenueGrowthYoY: number | null = fd.revenueGrowth?.raw ? fd.revenueGrowth.raw * 100 : null;
      let revenueGrowthDesc = fd.revenueGrowth?.raw ? formatPercent(fd.revenueGrowth.raw) : 'N/A';

      if (annualIncome.length >= 2 && annualIncome[0].totalRevenue && annualIncome[1].totalRevenue) {
        const yoy = calculateGrowth(annualIncome[0].totalRevenue, annualIncome[1].totalRevenue);
        if (revenueGrowthYoY == null) {
          revenueGrowthYoY = yoy.growthPercent;
          revenueGrowthDesc = yoy.description;
        }
      }

      let revenueGrowthQoQ: number | null = null;
      let revenueGrowthQoQDesc = 'N/A';
      if (quarterlyIncome.length >= 2 && quarterlyIncome[0].totalRevenue && quarterlyIncome[1].totalRevenue) {
        const qoq = calculateGrowth(quarterlyIncome[0].totalRevenue, quarterlyIncome[1].totalRevenue);
        revenueGrowthQoQ = qoq.growthPercent;
        revenueGrowthQoQDesc = qoq.description;
      }

      let netIncomeGrowthYoY: number | null = fd.earningsGrowth?.raw ? fd.earningsGrowth.raw * 100 : null;
      let netIncomeGrowthDesc = fd.earningsGrowth?.raw ? formatPercent(fd.earningsGrowth.raw) : 'N/A';
      if (annualIncome.length >= 2 && annualIncome[0].netIncome != null && annualIncome[1].netIncome != null) {
        const yoy = calculateGrowth(annualIncome[0].netIncome, annualIncome[1].netIncome);
        if (netIncomeGrowthYoY == null) {
          netIncomeGrowthYoY = yoy.growthPercent;
          netIncomeGrowthDesc = yoy.description;
        }
      }

      let netIncomeGrowthQoQ: number | null = ks.earningsQuarterlyGrowth?.raw ? ks.earningsQuarterlyGrowth.raw * 100 : null;
      let netIncomeGrowthQoQDesc = ks.earningsQuarterlyGrowth?.raw ? formatPercent(ks.earningsQuarterlyGrowth.raw) : 'N/A';
      if (quarterlyIncome.length >= 2 && quarterlyIncome[0].netIncome != null && quarterlyIncome[1].netIncome != null) {
        const qoq = calculateGrowth(quarterlyIncome[0].netIncome, quarterlyIncome[1].netIncome);
        if (netIncomeGrowthQoQ == null) {
          netIncomeGrowthQoQ = qoq.growthPercent;
          netIncomeGrowthQoQDesc = qoq.description;
        }
      }

      let epsGrowthYoY: number | null = null;
      let epsGrowthDesc = 'N/A';
      if (annualIncome.length >= 2 && annualIncome[0].eps != null && annualIncome[1].eps != null) {
        const yoy = calculateGrowth(annualIncome[0].eps, annualIncome[1].eps);
        epsGrowthYoY = yoy.growthPercent;
        epsGrowthDesc = yoy.description;
      }

      const growth: GrowthMetrics = {
        revenueGrowthYoY,
        revenueGrowthQoQ,
        revenueGrowthDescription: `${revenueGrowthDesc}${revenueGrowthQoQDesc !== 'N/A' ? ` (QoQ: ${revenueGrowthQoQDesc})` : ''}`,
        netIncomeGrowthYoY,
        netIncomeGrowthQoQ,
        netIncomeGrowthDescription: `${netIncomeGrowthDesc}${netIncomeGrowthQoQDesc !== 'N/A' ? ` (QoQ: ${netIncomeGrowthQoQDesc})` : ''}`,
        epsGrowthYoY,
        epsGrowthDescription: epsGrowthDesc,
      };

      // 4. Fundamental Ratios Categorization
      // Valuation
      const peTrailing = sd.trailingPE?.raw ?? null;
      const peForward = ks.forwardPE?.raw ?? null;
      const pb = ks.priceToBook?.raw ?? null;
      const trailingEps = ks.trailingEps?.raw ?? null;
      const forwardEps = ks.forwardEps?.raw ?? null;
      const bookValue = ks.bookValue?.raw ?? null;
      const ev = ks.enterpriseValue?.raw ?? null;
      const evToEbitda = ks.enterpriseToEbitda?.raw ?? null;
      const evToRevenue = ks.enterpriseToRevenue?.raw ?? null;
      const peg = ks.pegRatio?.raw ?? null;

      const valuationRatios: FinancialRatioItem[] = [
        {
          key: 'enterpriseValue',
          name: 'Enterprise Value (EV)',
          value: ev,
          formatted: formatINR(ev),
          category: 'valuation',
          isReported: true,
          formula: 'Market Capitalization + Total Debt - Cash & Cash Equivalents',
        },
        {
          key: 'evToRevenue',
          name: 'EV / Revenue',
          value: evToRevenue,
          formatted: evToRevenue ? `${evToRevenue.toFixed(2)}x` : 'N/A',
          category: 'valuation',
          isReported: true,
          formula: 'Enterprise Value / Total Annual Revenue',
        },
        {
          key: 'peTrailing',
          name: 'Trailing P/E Ratio',
          value: peTrailing,
          formatted: peTrailing ? `${peTrailing.toFixed(2)}x` : 'N/A',
          category: 'valuation',
          isReported: true,
          formula: 'Current Market Price / Trailing 12-Month EPS',
          benchmark: 'Industry average ~18x - 25x',
          interpretation: peTrailing && peTrailing > 0 ? (peTrailing > 30 ? 'High valuation multiple' : 'Moderate valuation multiple') : 'Negative or unmeaningful',
        },
        {
          key: 'peForward',
          name: 'Forward P/E Ratio',
          value: peForward,
          formatted: peForward ? `${peForward.toFixed(2)}x` : 'N/A',
          category: 'valuation',
          isReported: true,
          formula: 'Current Market Price / Projected Forward 12-Month EPS',
          benchmark: 'Forward P/E accounts for analyst earnings projections',
        },
        {
          key: 'pbRatio',
          name: 'Price-to-Book (P/B)',
          value: pb,
          formatted: pb ? `${pb.toFixed(2)}x` : 'N/A',
          category: 'valuation',
          isReported: true,
          formula: 'Market Price / Book Value Per Share',
          benchmark: '< 3.0x generally conservative for non-asset-light businesses',
        },
        {
          key: 'evToEbitda',
          name: 'EV / EBITDA',
          value: evToEbitda,
          formatted: evToEbitda ? `${evToEbitda.toFixed(2)}x` : 'N/A',
          category: 'valuation',
          isReported: true,
          formula: 'Enterprise Value / Operating EBITDA',
          benchmark: '< 15x considered reasonable across industrial sectors',
        },
        {
          key: 'trailingEps',
          name: 'Trailing EPS (TTM)',
          value: trailingEps,
          formatted: trailingEps ? `₹${trailingEps.toFixed(2)}` : 'N/A',
          category: 'valuation',
          isReported: true,
          formula: 'Total Net Income / Total Diluted Shares Outstanding',
        },
        {
          key: 'forwardEps',
          name: 'Forward EPS',
          value: forwardEps,
          formatted: forwardEps ? `₹${forwardEps.toFixed(2)}` : 'N/A',
          category: 'valuation',
          isReported: true,
          formula: 'Consensus Expected Earnings Per Share',
        },
        {
          key: 'bookValue',
          name: 'Book Value Per Share',
          value: bookValue,
          formatted: bookValue ? `₹${bookValue.toFixed(2)}` : 'N/A',
          category: 'valuation',
          isReported: true,
          formula: 'Total Stockholders Equity / Shares Outstanding',
        },
        {
          key: 'pegRatio',
          name: 'PEG Ratio',
          value: peg,
          formatted: peg ? `${peg.toFixed(2)}` : 'N/A',
          category: 'valuation',
          isReported: true,
          formula: 'P/E Ratio / Annual Earnings Growth Rate',
          benchmark: '< 1.0 indicates potential undervaluation relative to growth',
        },
      ];

      // Profitability
      const grossMargin = fd.grossMargins?.raw ?? null;
      const operatingMargin = fd.operatingMargins?.raw ?? null;
      const profitMargin = fd.profitMargins?.raw ?? null;
      const roe = fd.returnOnEquity?.raw ?? null;
      const roa = fd.returnOnAssets?.raw ?? null;
      const ebitdaMargin = fd.ebitdaMargins?.raw ?? null;

      const profitabilityRatios: FinancialRatioItem[] = [
        {
          key: 'operatingMargin',
          name: 'Operating Margin',
          value: operatingMargin,
          formatted: formatPercent(operatingMargin),
          category: 'profitability',
          isReported: true,
          formula: 'Operating Income / Total Revenue',
          benchmark: '> 15% demonstrates pricing power and operational efficiency',
        },
        {
          key: 'profitMargin',
          name: 'Net Profit Margin',
          value: profitMargin,
          formatted: formatPercent(profitMargin),
          category: 'profitability',
          isReported: true,
          formula: 'Net Income / Total Revenue',
          benchmark: 'Sector-dependent; > 10% indicates healthy bottom-line conversion',
        },
        {
          key: 'grossMargin',
          name: 'Gross Margin',
          value: grossMargin,
          formatted: formatPercent(grossMargin),
          category: 'profitability',
          isReported: true,
          formula: 'Gross Profit / Total Revenue',
        },
        {
          key: 'roe',
          name: 'Return on Equity (ROE)',
          value: roe,
          formatted: formatPercent(roe),
          category: 'profitability',
          isReported: true,
          formula: 'Net Income / Average Shareholders Equity',
          benchmark: '> 15% indicates superior capital compounding',
        },
        {
          key: 'roa',
          name: 'Return on Assets (ROA)',
          value: roa,
          formatted: formatPercent(roa),
          category: 'profitability',
          isReported: true,
          formula: 'Net Income / Total Assets',
          benchmark: '> 5% indicates efficient asset utilization',
        },
        {
          key: 'ebitdaMargin',
          name: 'EBITDA Margin',
          value: ebitdaMargin,
          formatted: formatPercent(ebitdaMargin),
          category: 'profitability',
          isReported: true,
          formula: 'EBITDA / Total Revenue',
        },
      ];

      // Financial Health
      const debtToEquity = fd.debtToEquity?.raw ?? null;
      const currentRatio = fd.currentRatio?.raw ?? null;
      const quickRatio = fd.quickRatio?.raw ?? null;
      const totalCash = fd.totalCash?.raw ?? null;
      const totalDebt = fd.totalDebt?.raw ?? null;

      let cashToDebtRatio: number | null = null;
      if (totalCash != null && totalDebt != null && totalDebt > 0) {
        cashToDebtRatio = Math.round((totalCash / totalDebt) * 100) / 100;
      }

      const healthRatios: FinancialRatioItem[] = [
        {
          key: 'debtToEquity',
          name: 'Debt-to-Equity Ratio',
          value: debtToEquity,
          formatted: debtToEquity != null ? (debtToEquity > 10 ? `${debtToEquity.toFixed(2)}%` : `${debtToEquity.toFixed(2)}x`) : 'N/A',
          category: 'health',
          isReported: true,
          formula: 'Total Debt / Total Stockholders Equity',
          benchmark: '< 1.0 (or < 100%) indicates low balance sheet leverage',
        },
        {
          key: 'currentRatio',
          name: 'Current Ratio',
          value: currentRatio,
          formatted: currentRatio ? `${currentRatio.toFixed(2)}x` : 'N/A',
          category: 'health',
          isReported: true,
          formula: 'Current Assets / Current Liabilities',
          benchmark: '> 1.2x reflects adequate short-term solvency',
        },
        {
          key: 'quickRatio',
          name: 'Quick Ratio (Acid Test)',
          value: quickRatio,
          formatted: quickRatio ? `${quickRatio.toFixed(2)}x` : 'N/A',
          category: 'health',
          isReported: true,
          formula: '(Cash + Marketable Securities + Receivables) / Current Liabilities',
          benchmark: '> 0.8x indicates immediate liquidity without selling inventory',
        },
        {
          key: 'cashToDebt',
          name: 'Cash-to-Debt Ratio',
          value: cashToDebtRatio,
          formatted: cashToDebtRatio != null ? `${cashToDebtRatio.toFixed(2)}x` : 'N/A',
          category: 'health',
          isReported: false,
          formula: 'Total Cash & Equivalents / Total Debt',
          benchmark: '> 1.0x indicates net-cash position (zero net debt)',
        },
        {
          key: 'totalCash',
          name: 'Total Cash & Equivalents',
          value: totalCash,
          formatted: formatINR(totalCash),
          category: 'health',
          isReported: true,
          formula: 'Balance Sheet Cash & Short-Term Marketable Investments',
        },
        {
          key: 'totalDebt',
          name: 'Total Debt',
          value: totalDebt,
          formatted: formatINR(totalDebt),
          category: 'health',
          isReported: true,
          formula: 'Short-Term Borrowings + Long-Term Debt Obligations',
        },
      ];

      // Cash Flow Quality
      const opCashFlow = fd.operatingCashflow?.raw ?? null;
      const freeCashFlow = fd.freeCashflow?.raw ?? null;

      let cfoToNetIncomeRatio: number | null = null;
      let cfoQualityDesc = 'N/A';
      const latestAnnualNetIncome = annualIncome[0]?.netIncome;

      if (opCashFlow != null && latestAnnualNetIncome != null && latestAnnualNetIncome > 0) {
        cfoToNetIncomeRatio = Math.round((opCashFlow / latestAnnualNetIncome) * 100) / 100;
        cfoQualityDesc =
          cfoToNetIncomeRatio >= 1.0
            ? 'High Quality (Operating cash flow exceeds accounting net profit)'
            : 'Moderate (Operating cash flow trails net profit)';
      }

      const cashFlowRatios: FinancialRatioItem[] = [
        {
          key: 'operatingCashFlow',
          name: 'Operating Cash Flow (TTM)',
          value: opCashFlow,
          formatted: formatINR(opCashFlow),
          category: 'cashflow',
          isReported: true,
          formula: 'Cash Generated from Core Business Operations',
        },
        {
          key: 'freeCashFlow',
          name: 'Free Cash Flow (TTM)',
          value: freeCashFlow,
          formatted: formatINR(freeCashFlow),
          category: 'cashflow',
          isReported: true,
          formula: 'Operating Cash Flow - Capital Expenditures',
          benchmark: 'Positive FCF allows reinvestment, dividends, and debt reduction',
        },
        {
          key: 'cfoToNetIncome',
          name: 'Cash Flow to Net Income Quality',
          value: cfoToNetIncomeRatio,
          formatted: cfoToNetIncomeRatio != null ? `${cfoToNetIncomeRatio.toFixed(2)}x` : 'N/A',
          category: 'cashflow',
          isReported: false,
          formula: 'Operating Cash Flow / Net Income',
          benchmark: '> 1.0x indicates solid cash-backed earnings',
          interpretation: cfoQualityDesc,
        },
      ];

      const ratios: Record<RatioCategory, FinancialRatioItem[]> = {
        valuation: valuationRatios,
        profitability: profitabilityRatios,
        health: healthRatios,
        cashflow: cashFlowRatios,
      };

      // 5. Peer Comparison Data
      let peersData: PeerComparisonData | null = null;
      const sector = profile.sector || 'General';
      const peerSymbols = (SECTOR_PEER_GROUPS[sector] || []).filter((s) => s !== cleanSymbol).slice(0, 4);

      if (peerSymbols.length > 0) {
        const peerQuotes = await Promise.all(peerSymbols.map((s) => fetchStockQuote(s)));
        const peerItems: PeerComparisonItem[] = peerQuotes.map((q) => {
          return {
            symbol: q.symbol,
            companyName: q.companyName,
            exchange: q.exchange,
            price: q.price,
            marketCap: null, // Populated if available
            peRatio: null,
            pbRatio: null,
            netMargin: null,
            roe: null,
            debtToEquity: null,
          };
        });

        peersData = {
          sector,
          industry: profile.industry || 'Equities',
          context: `Comparing ${cleanSymbol} with prominent Indian companies in the ${sector} sector.`,
          peers: peerItems,
        };
      }

      const result: NormalizedFundamentals = {
        symbol: cleanSymbol,
        companyName,
        profile,
        ratios,
        growth,
        incomeStatement: {
          quarterly: quarterlyIncome,
          annual: annualIncome,
        },
        balanceSheet: {
          quarterly: quarterlyBalance,
          annual: annualBalance,
        },
        cashFlow: {
          quarterly: quarterlyCashFlow,
          annual: annualCashFlow,
        },
        history: {
          quarterly: quarterlyHistory,
          annual: annualHistory,
        },
        peers: peersData,
        lastUpdated: new Date().toISOString(),
        source: `${exchange} via Yahoo Finance Fundamentals`,
        dataStatus: annualIncome.length > 0 || quarterlyIncome.length > 0 ? 'complete' : 'partial',
      };

      // Cache for 30 minutes (1800 seconds)
      memoryCache.set(cacheKey, result, 1800);
      return result;
    } catch (err) {
      console.error(`[FundamentalsService] Error getting fundamentals for ${inputSymbol}:`, err);
      return null;
    } finally {
      inFlightFundamentals.delete(cleanSymbol);
    }
  })();

  inFlightFundamentals.set(cleanSymbol, task);
  return task;
}
