import {
  fetchStockQuote,
  fetchHistoricalData,
  fetchAllIndices,
  isIndianMarketOpen,
} from '../providers/marketDataProvider.js';
import { getLatestNews } from '../providers/newsProvider.js';
import { getCompanyFundamentals } from './fundamentalsService.js';
import type {
  TimeFrame,
  DataQualityStatus,
  ReportSource,
  NormalizedQuote,
  NormalizedChartPoint,
  NormalizedNewsArticle,
  NormalizedIndex,
  NormalizedFundamentals,
} from '../types.js';

export interface PreparedStockData {
  stock: {
    symbol: string;
    companyName: string;
    exchange: string;
    sector: string | null;
    currentPrice: number | null;
    priceChange: number | null;
    percentageChange: number | null;
    currency: string;
    volume: number | null;
    dayHigh: number | null;
    dayLow: number | null;
    previousClose: number | null;
    timestamp: string | null;
    dataProvider: string;
    dataStatus: string;
    delayNotice: string;
  };
  fundamentals?: NormalizedFundamentals | null;
  historical: {
    timeframe: TimeFrame;
    totalPoints: number;
    periodStart: { date: string; close: number } | null;
    periodEnd: { date: string; close: number } | null;
    periodChangePercent: number | null;
    periodHigh: number | null;
    periodLow: number | null;
    rangePercent: number | null;
    averageVolume: number | null;
    volatilityContext: string;
    progressionSummary: Array<{ date: string; close: number; volume?: number }>;
  };
  news: Array<{
    title: string;
    source: string;
    publishedAt: string | null;
    description: string;
    url: string;
    relatedCompany: string | null;
    relatedSymbols: string[];
    isDirectlyRelated: boolean;
  }>;
  broaderMarket: {
    indices: Array<{
      name: string;
      symbol: string;
      value: number;
      change: number;
      changePercent: number;
      status: string;
      dataStatus: string;
    }>;
    marketSession: {
      isOpen: boolean;
      status: string;
      reason: string;
    };
  };
  dataQuality: {
    status: DataQualityStatus;
    missingData: string[];
    warnings: string[];
  };
  sources: ReportSource[];
}

export interface PreparedMarketData {
  indices: Array<{
    name: string;
    symbol: string;
    value: number;
    change: number;
    changePercent: number;
    status: string;
    dataStatus: string;
    delayNotice: string;
  }>;
  marketSession: {
    isOpen: boolean;
    status: string;
    reason: string;
  };
  news: Array<{
    title: string;
    source: string;
    publishedAt: string | null;
    description: string;
    url: string;
  }>;
  dataQuality: {
    status: DataQualityStatus;
    missingData: string[];
    warnings: string[];
  };
  sources: ReportSource[];
}

/**
 * Downsamples historical candles to a compact representative series
 * to minimize LLM token usage while preserving overall progression.
 */
function downsampleCandles(
  points: NormalizedChartPoint[],
  maxPoints: number = 20
): Array<{ date: string; close: number; volume?: number }> {
  if (points.length === 0) return [];
  if (points.length <= maxPoints) {
    return points.map((p) => ({
      date: p.date,
      close: Number(p.close.toFixed(2)),
      volume: p.volume,
    }));
  }

  const step = (points.length - 1) / (maxPoints - 1);
  const sampleIndices = new Set<number>();
  sampleIndices.add(0);
  for (let i = 1; i < maxPoints - 1; i++) {
    sampleIndices.add(Math.round(i * step));
  }
  sampleIndices.add(points.length - 1);

  const sortedIndices = Array.from(sampleIndices).sort((a, b) => a - b);
  return sortedIndices.map((idx) => ({
    date: points[idx].date,
    close: Number(points[idx].close.toFixed(2)),
    volume: points[idx].volume,
  }));
}

/**
 * Filters news articles for relevance to a specific stock
 */
function filterAndTagNews(
  articles: NormalizedNewsArticle[],
  symbol: string,
  companyName: string
): PreparedStockData['news'] {
  const cleanSym = symbol.toUpperCase().replace(/\.(NS|BO)$/, '');
  const nameTokens = companyName
    .toUpperCase()
    .split(/\s+/)
    .filter((w) => w.length > 3 && !['LIMITED', 'LTD', 'INDIA', 'CORP', 'HOLDINGS'].includes(w));

  const directMatches: PreparedStockData['news'] = [];
  const generalMatches: PreparedStockData['news'] = [];

  for (const art of articles) {
    const textUpper = `${art.title} ${art.description}`.toUpperCase();
    const hasSymbol =
      art.relatedSymbols.some((s) => s.toUpperCase().includes(cleanSym)) ||
      textUpper.includes(cleanSym);
    const hasNameToken = nameTokens.some((tok) => textUpper.includes(tok));

    const isDirect = hasSymbol || hasNameToken;
    const item = {
      title: art.title,
      source: art.source,
      publishedAt: art.publishedAt,
      description: art.description,
      url: art.url,
      relatedCompany: art.relatedCompany,
      relatedSymbols: art.relatedSymbols,
      isDirectlyRelated: isDirect,
    };

    if (isDirect) {
      directMatches.push(item);
    } else {
      generalMatches.push(item);
    }
  }

  // Combine direct matches first (up to 6), filled with general market news (up to 8 total)
  const result = [...directMatches.slice(0, 6)];
  const remainingSlots = Math.max(0, 8 - result.length);
  result.push(...generalMatches.slice(0, remainingSlots));

  return result;
}

/**
 * Prepares normalized, compact stock data package for Claude AI
 */
export async function prepareStockData(
  symbol: string,
  timeframe: TimeFrame
): Promise<PreparedStockData> {
  const cleanSymbol = symbol.trim().toUpperCase();

  // Concurrently fetch quote, historical series, stock-specific news, index overview, and company fundamentals
  const [quoteRes, historyRes, newsRes, indicesRes, fundamentalsRes] = await Promise.allSettled([
    fetchStockQuote(cleanSymbol),
    fetchHistoricalData(cleanSymbol, timeframe),
    getLatestNews(cleanSymbol, 12),
    fetchAllIndices(),
    getCompanyFundamentals(cleanSymbol),
  ]);

  const quote: NormalizedQuote =
    quoteRes.status === 'fulfilled'
      ? quoteRes.value
      : {
          symbol: cleanSymbol,
          companyName: cleanSymbol,
          exchange: 'NSE',
          price: null,
          change: null,
          changePercent: null,
          currency: 'INR',
          volume: null,
          dayHigh: null,
          dayLow: null,
          previousClose: null,
          timestamp: null,
          source: 'Yahoo Finance',
          dataStatus: 'unavailable',
          delayNotice: 'Failed to retrieve quote',
        };

  const historyPoints: NormalizedChartPoint[] =
    historyRes.status === 'fulfilled' ? historyRes.value.data : [];

  const rawNews: NormalizedNewsArticle[] =
    newsRes.status === 'fulfilled' ? newsRes.value : [];

  const indices: NormalizedIndex[] =
    indicesRes.status === 'fulfilled' ? indicesRes.value : [];

  const marketSession = isIndianMarketOpen();

  // Missing data and quality tracking
  const missingData: string[] = [];
  const warnings: string[] = [];

  if (quote.dataStatus === 'unavailable' || quote.price === null) {
    missingData.push('Real-time equity quote currently unavailable');
  }
  if (quote.volume === null) {
    missingData.push('Current trading volume not reported by feed');
  }
  if (historyPoints.length === 0) {
    missingData.push(`Historical price series unavailable for timeframe ${timeframe}`);
  }
  if (!marketSession.isOpen) {
    warnings.push(`Market session is ${marketSession.status}: ${marketSession.reason}`);
  }
  if (quote.delayNotice && quote.delayNotice.toLowerCase().includes('delayed')) {
    warnings.push(`Feed notification: ${quote.delayNotice}`);
  }

  // Calculate historical statistics
  let periodStart: { date: string; close: number } | null = null;
  let periodEnd: { date: string; close: number } | null = null;
  let periodChangePercent: number | null = null;
  let periodHigh: number | null = null;
  let periodLow: number | null = null;
  let rangePercent: number | null = null;
  let averageVolume: number | null = null;
  let volatilityContext = 'Insufficient data to compute volatility';

  if (historyPoints.length > 0) {
    const first = historyPoints[0];
    const last = historyPoints[historyPoints.length - 1];
    periodStart = { date: first.date, close: Number(first.close.toFixed(2)) };
    periodEnd = { date: last.date, close: Number(last.close.toFixed(2)) };

    if (first.close > 0) {
      periodChangePercent = Number(
        (((last.close - first.close) / first.close) * 100).toFixed(2)
      );
    }

    const highs = historyPoints.map((p) => p.high || p.close).filter((v) => v > 0);
    const lows = historyPoints.map((p) => p.low || p.close).filter((v) => v > 0);
    if (highs.length > 0) periodHigh = Number(Math.max(...highs).toFixed(2));
    if (lows.length > 0) periodLow = Number(Math.min(...lows).toFixed(2));

    if (periodHigh !== null && periodLow !== null && periodLow > 0) {
      rangePercent = Number((((periodHigh - periodLow) / periodLow) * 100).toFixed(2));
      volatilityContext = `Historical trading range spanned ${rangePercent}% between low ₹${periodLow} and high ₹${periodHigh} over ${timeframe}`;
    }

    const volumes = historyPoints.map((p) => p.volume).filter((v) => v > 0);
    if (volumes.length > 0) {
      const sum = volumes.reduce((acc, v) => acc + v, 0);
      averageVolume = Math.round(sum / volumes.length);
    }
  }

  // Filter and prioritize news
  const taggedNews = filterAndTagNews(rawNews, cleanSymbol, quote.companyName);
  const directNewsCount = taggedNews.filter((n) => n.isDirectlyRelated).length;
  if (directNewsCount === 0) {
    warnings.push('No company-specific news found; general market headlines included for macro context');
  }

  // Overall status classification
  let qualityStatus: DataQualityStatus = 'complete';
  if (quote.price === null && historyPoints.length === 0) {
    qualityStatus = 'insufficient';
  } else if (
    quote.price === null ||
    historyPoints.length === 0 ||
    missingData.length > 1
  ) {
    qualityStatus = 'partial';
  }

  // Prepare grounded source list
  const sources: ReportSource[] = [];

  if (quote.price !== null) {
    sources.push({
      title: `${quote.companyName} (${quote.symbol}) Real-Time Feed`,
      source: quote.source || 'Yahoo Finance',
      timestamp: quote.timestamp || new Date().toISOString(),
      type: 'quote',
    });
  }

  if (historyPoints.length > 0) {
    sources.push({
      title: `${timeframe} Historical Candlesticks (${historyPoints.length} intervals)`,
      source: 'NSE / Yahoo Finance Historical',
      timestamp: historyPoints[historyPoints.length - 1].date,
      type: 'historical',
    });
  }

  for (const idx of indices) {
    if (idx.value > 0) {
      sources.push({
        title: `${idx.name} Index Feed (${idx.exchange})`,
        source: idx.source || 'NSE/BSE',
        timestamp: idx.lastUpdated || new Date().toISOString(),
        type: 'index',
      });
    }
  }

  for (const item of taggedNews) {
    sources.push({
      title: item.title,
      source: item.source,
      url: item.url,
      timestamp: item.publishedAt || undefined,
      type: 'news',
    });
  }

  const fundamentals: NormalizedFundamentals | null =
    fundamentalsRes.status === 'fulfilled' ? fundamentalsRes.value : null;

  if (fundamentals) {
    sources.push({
      title: `${cleanSymbol} Company Financials & Ratios`,
      source: fundamentals.source,
      timestamp: fundamentals.lastUpdated,
      type: 'quote',
    });
  } else {
    warnings.push('Fundamental financial statements currently unavailable for this symbol');
  }

  return {
    stock: {
      symbol: quote.symbol,
      companyName: quote.companyName,
      exchange: quote.exchange,
      sector: fundamentals?.profile?.sector || null,
      currentPrice: quote.price,
      priceChange: quote.change,
      percentageChange: quote.changePercent,
      currency: quote.currency,
      volume: quote.volume,
      dayHigh: quote.dayHigh,
      dayLow: quote.dayLow,
      previousClose: quote.previousClose,
      timestamp: quote.timestamp,
      dataProvider: quote.source,
      dataStatus: quote.dataStatus,
      delayNotice: quote.delayNotice,
    },
    fundamentals,
    historical: {
      timeframe,
      totalPoints: historyPoints.length,
      periodStart,
      periodEnd,
      periodChangePercent,
      periodHigh,
      periodLow,
      rangePercent,
      averageVolume,
      volatilityContext,
      progressionSummary: downsampleCandles(historyPoints, 20),
    },
    news: taggedNews,
    broaderMarket: {
      indices: indices.map((idx) => ({
        name: idx.name,
        symbol: idx.symbol,
        value: idx.value,
        change: idx.change,
        changePercent: idx.changePercent,
        status: idx.status,
        dataStatus: idx.dataStatus,
      })),
      marketSession,
    },
    dataQuality: {
      status: qualityStatus,
      missingData,
      warnings,
    },
    sources,
  };
}

/**
 * Prepares data for broader market analysis
 */
export async function prepareMarketOverviewData(
  _timeframe: TimeFrame = '1D'
): Promise<PreparedMarketData> {
  const [indicesRes, newsRes] = await Promise.allSettled([
    fetchAllIndices(),
    getLatestNews(undefined, 10),
  ]);

  const indices = indicesRes.status === 'fulfilled' ? indicesRes.value : [];
  const rawNews = newsRes.status === 'fulfilled' ? newsRes.value : [];
  const marketSession = isIndianMarketOpen();

  const missingData: string[] = [];
  const warnings: string[] = [];

  if (indices.length === 0) {
    missingData.push('Benchmark indices feed unavailable');
  }
  if (!marketSession.isOpen) {
    warnings.push(`Indian market is ${marketSession.status}: ${marketSession.reason}`);
  }

  const sources: ReportSource[] = indices.map((idx) => ({
    title: `${idx.name} Benchmark Level`,
    source: idx.source,
    timestamp: idx.lastUpdated,
    type: 'index' as const,
  }));

  for (const n of rawNews) {
    sources.push({
      title: n.title,
      source: n.source,
      url: n.url,
      timestamp: n.publishedAt || undefined,
      type: 'news' as const,
    });
  }

  return {
    indices: indices.map((idx) => ({
      name: idx.name,
      symbol: idx.symbol,
      value: idx.value,
      change: idx.change,
      changePercent: idx.changePercent,
      status: idx.status,
      dataStatus: idx.dataStatus,
      delayNotice: idx.delayNotice,
    })),
    marketSession,
    news: rawNews.map((n) => ({
      title: n.title,
      source: n.source,
      publishedAt: n.publishedAt,
      description: n.description,
      url: n.url,
    })),
    dataQuality: {
      status: indices.length > 0 ? 'complete' : 'partial',
      missingData,
      warnings,
    },
    sources,
  };
}
