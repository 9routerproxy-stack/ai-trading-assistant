import type {
  NormalizedIndex,
  NormalizedQuote,
  NormalizedChartPoint,
  StockSearchResult,
  TimeFrame,
  DataStatus,
  MarketStatus,
} from '../types.js';

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

const INDEX_CONFIGS: { id: string; name: string; symbol: string; exchange: string }[] = [
  { id: 'nifty-50', name: 'NIFTY 50', symbol: '^NSEI', exchange: 'NSE' },
  { id: 'sensex', name: 'SENSEX', symbol: '^BSESN', exchange: 'BSE' },
  { id: 'bank-nifty', name: 'BANK NIFTY', symbol: '^NSEBANK', exchange: 'NSE' },
  { id: 'nifty-it', name: 'NIFTY IT', symbol: '^CNXIT', exchange: 'NSE' },
];

export function isIndianMarketOpen(): { isOpen: boolean; status: MarketStatus; reason: string } {
  // Current time in IST (UTC + 5:30)
  const now = new Date();
  const utcMillis = now.getTime() + now.getTimezoneOffset() * 60000;
  const istDate = new Date(utcMillis + 5.5 * 3600000);

  const day = istDate.getDay(); // 0 is Sunday, 6 is Saturday
  const hours = istDate.getHours();
  const minutes = istDate.getMinutes();
  const currentMinutes = hours * 60 + minutes;

  if (day === 0 || day === 6) {
    return { isOpen: false, status: 'closed', reason: 'Weekend — Market Closed' };
  }

  // Pre-market: 9:00 - 9:15 AM (540 - 555 mins)
  if (currentMinutes >= 540 && currentMinutes < 555) {
    return { isOpen: false, status: 'pre-market', reason: 'Pre-market Session (09:00 - 09:15 IST)' };
  }

  // Regular market: 9:15 AM - 3:30 PM (555 - 930 mins)
  if (currentMinutes >= 555 && currentMinutes <= 930) {
    return { isOpen: true, status: 'open', reason: 'Regular Trading Session (09:15 - 15:30 IST)' };
  }

  // After hours: 3:30 PM - 4:00 PM
  if (currentMinutes > 930 && currentMinutes <= 960) {
    return { isOpen: false, status: 'after-hours', reason: 'Post-market Session' };
  }

  return { isOpen: false, status: 'closed', reason: 'Market Closed (Trading Hours: 09:15 - 15:30 IST)' };
}

function resolveSymbol(inputSymbol: string): string {
  const sym = inputSymbol.trim().toUpperCase();
  // Keep index symbols verbatim
  if (sym.startsWith('^')) return sym;
  // If already ends with an exchange suffix, return as is
  if (sym.endsWith('.NS') || sym.endsWith('.BO')) return sym;
  // Default Indian equity queries to NSE (.NS)
  return `${sym}.NS`;
}

export async function fetchIndexData(indexConfig: { id: string; name: string; symbol: string; exchange: string }): Promise<NormalizedIndex | null> {
  try {
    const encoded = encodeURIComponent(indexConfig.symbol);
    // Request 1-day 5-minute candles to generate accurate sparklines and current quote
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?interval=5m&range=1d`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
    });

    if (!res.ok) {
      console.warn(`Failed to fetch index ${indexConfig.symbol}: HTTP ${res.status}`);
      return null;
    }

    const data = (await res.json()) as any;
    const result = data.chart?.result?.[0];
    if (!result || !result.meta) return null;

    const meta = result.meta;
    const price = meta.regularMarketPrice ?? meta.chartPreviousClose ?? 0;
    const prevClose = meta.chartPreviousClose ?? price;
    const change = Math.round(((price - prevClose) + Number.EPSILON) * 100) / 100;
    const changePercent = prevClose ? Math.round(((change / prevClose) * 100 + Number.EPSILON) * 100) / 100 : 0;

    // Sparkline points from intraday closes (last 10-20 points)
    const rawCloses: (number | null)[] = result.indicators?.quote?.[0]?.close || [];
    const validCloses = rawCloses.filter((c): c is number => c != null && !isNaN(c));
    let sparklineData: number[] = [];
    if (validCloses.length > 0) {
      // Sample down to max 20 points
      const step = Math.max(1, Math.floor(validCloses.length / 20));
      sparklineData = validCloses.filter((_, idx) => idx % step === 0).slice(-20);
      if (sparklineData[sparklineData.length - 1] !== price) {
        sparklineData.push(price);
      }
    } else {
      sparklineData = [prevClose, price];
    }

    const marketState = isIndianMarketOpen();
    const dataStatus: DataStatus = marketState.isOpen ? 'delayed' : 'closed';
    const delayNotice = marketState.isOpen ? 'NSE/BSE (Delayed 15m)' : 'Market Closed (Last Session Close)';

    return {
      id: indexConfig.id,
      name: indexConfig.name,
      symbol: indexConfig.symbol,
      exchange: indexConfig.exchange,
      value: Math.round(price * 100) / 100,
      change,
      changePercent,
      status: marketState.status,
      lastUpdated: new Date((meta.regularMarketTime || Date.now() / 1000) * 1000).toISOString(),
      source: `${indexConfig.exchange} via Yahoo Finance`,
      dataStatus,
      delayNotice,
      sparklineData,
    };
  } catch (err) {
    console.error(`Error fetching index ${indexConfig.symbol}:`, err);
    return null;
  }
}

export async function fetchAllIndices(): Promise<NormalizedIndex[]> {
  const promises = INDEX_CONFIGS.map(cfg => fetchIndexData(cfg));
  const results = await Promise.all(promises);
  return results.filter((r): r is NormalizedIndex => r !== null);
}

export async function fetchStockQuote(inputSymbol: string): Promise<NormalizedQuote> {
  const resolved = resolveSymbol(inputSymbol);
  const cleanSymbol = inputSymbol.trim().toUpperCase().replace(/\.(NS|BO)$/, '');
  const exchange = resolved.endsWith('.BO') ? 'BSE' : 'NSE';

  try {
    const encoded = encodeURIComponent(resolved);
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?interval=15m&range=1d`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
    });

    if (!res.ok) {
      return {
        symbol: cleanSymbol,
        companyName: cleanSymbol,
        exchange,
        price: null,
        change: null,
        changePercent: null,
        currency: 'INR',
        volume: null,
        dayHigh: null,
        dayLow: null,
        previousClose: null,
        timestamp: null,
        source: `${exchange} via Yahoo Finance`,
        dataStatus: 'unavailable',
        delayNotice: `Symbol ${inputSymbol} not found or delisted`,
      };
    }

    const data = (await res.json()) as any;
    const result = data.chart?.result?.[0];
    if (!result || !result.meta) {
      return {
        symbol: cleanSymbol,
        companyName: cleanSymbol,
        exchange,
        price: null,
        change: null,
        changePercent: null,
        currency: 'INR',
        volume: null,
        dayHigh: null,
        dayLow: null,
        previousClose: null,
        timestamp: null,
        source: `${exchange} via Yahoo Finance`,
        dataStatus: 'unavailable',
        delayNotice: 'No market quote data returned',
      };
    }

    const meta = result.meta;
    const price = meta.regularMarketPrice ?? meta.chartPreviousClose;
    const prevClose = meta.chartPreviousClose ?? price;
    const change = price && prevClose ? Math.round(((price - prevClose) + Number.EPSILON) * 100) / 100 : 0;
    const changePercent = prevClose && change ? Math.round(((change / prevClose) * 100 + Number.EPSILON) * 100) / 100 : 0;

    // Build sparkline from 15-min closes
    const rawCloses: (number | null)[] = result.indicators?.quote?.[0]?.close || [];
    const validCloses = rawCloses.filter((c): c is number => c != null && !isNaN(c));
    const sparklineData = validCloses.slice(-15);

    const marketState = isIndianMarketOpen();
    const dataStatus: DataStatus = marketState.isOpen ? 'delayed' : 'closed';
    const delayNotice = marketState.isOpen ? 'Delayed 15m' : 'Market Closed - Last Traded Price';

    return {
      symbol: cleanSymbol,
      companyName: meta.longName || meta.shortName || cleanSymbol,
      exchange: meta.fullExchangeName || exchange,
      price: price ? Math.round(price * 100) / 100 : null,
      change,
      changePercent,
      currency: meta.currency || 'INR',
      volume: meta.regularMarketVolume || null,
      dayHigh: meta.regularMarketDayHigh ? Math.round(meta.regularMarketDayHigh * 100) / 100 : null,
      dayLow: meta.regularMarketDayLow ? Math.round(meta.regularMarketDayLow * 100) / 100 : null,
      previousClose: prevClose ? Math.round(prevClose * 100) / 100 : null,
      timestamp: new Date((meta.regularMarketTime || Date.now() / 1000) * 1000).toISOString(),
      source: `${exchange} via Yahoo Finance`,
      dataStatus,
      delayNotice,
      sparklineData: sparklineData.length > 0 ? sparklineData : undefined,
    };
  } catch (err) {
    console.error(`Error in fetchStockQuote for ${inputSymbol}:`, err);
    return {
      symbol: cleanSymbol,
      companyName: cleanSymbol,
      exchange,
      price: null,
      change: null,
      changePercent: null,
      currency: 'INR',
      volume: null,
      dayHigh: null,
      dayLow: null,
      previousClose: null,
      timestamp: null,
      source: `${exchange} via Yahoo Finance`,
      dataStatus: 'unavailable',
      delayNotice: err instanceof Error ? err.message : 'Network error fetching quote',
    };
  }
}

export async function fetchHistoricalData(inputSymbol: string, timeframe: TimeFrame): Promise<{ symbol: string; timeframe: TimeFrame; data: NormalizedChartPoint[] }> {
  const resolved = resolveSymbol(inputSymbol);

  // Map timeframe to appropriate Yahoo Finance interval & range
  let interval = '1d';
  let range = '1mo';

  switch (timeframe) {
    case '1D':
      interval = '5m';
      range = '1d';
      break;
    case '1W':
      interval = '15m';
      range = '5d';
      break;
    case '1M':
      interval = '1d';
      range = '1mo';
      break;
    case '3M':
      interval = '1d';
      range = '3mo';
      break;
    case '6M':
      interval = '1d';
      range = '6mo';
      break;
    case '1Y':
      interval = '1wk';
      range = '1y';
      break;
  }

  try {
    const encoded = encodeURIComponent(resolved);
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?interval=${interval}&range=${range}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
    });

    if (!res.ok) {
      console.warn(`Historical data failed for ${resolved}: HTTP ${res.status}`);
      return { symbol: inputSymbol, timeframe, data: [] };
    }

    const data = (await res.json()) as any;
    const result = data.chart?.result?.[0];
    if (!result || !result.timestamp) {
      return { symbol: inputSymbol, timeframe, data: [] };
    }

    const timestamps: number[] = result.timestamp;
    const quotes = result.indicators?.quote?.[0] || {};
    const opens = quotes.open || [];
    const highs = quotes.high || [];
    const lows = quotes.low || [];
    const closes = quotes.close || [];
    const volumes = quotes.volume || [];

    const points: NormalizedChartPoint[] = [];

    for (let i = 0; i < timestamps.length; i++) {
      const close = closes[i];
      if (close == null || isNaN(close)) continue;

      const timeMillis = timestamps[i] * 1000;
      const d = new Date(timeMillis);

      let dateLabel = '';
      if (timeframe === '1D') {
        dateLabel = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } else if (timeframe === '1W') {
        dateLabel = `${d.toLocaleDateString([], { weekday: 'short' })} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      } else {
        dateLabel = d.toLocaleDateString([], { month: 'short', day: 'numeric', year: timeframe === '1Y' ? '2-digit' : undefined });
      }

      points.push({
        timestamp: timeMillis,
        date: dateLabel,
        open: opens[i] != null ? Math.round(opens[i] * 100) / 100 : Math.round(close * 100) / 100,
        high: highs[i] != null ? Math.round(highs[i] * 100) / 100 : Math.round(close * 100) / 100,
        low: lows[i] != null ? Math.round(lows[i] * 100) / 100 : Math.round(close * 100) / 100,
        close: Math.round(close * 100) / 100,
        value: Math.round(close * 100) / 100,
        volume: volumes[i] || 0,
      });
    }

    return {
      symbol: inputSymbol,
      timeframe,
      data: points,
    };
  } catch (err) {
    console.error(`Error in fetchHistoricalData for ${inputSymbol}:`, err);
    return { symbol: inputSymbol, timeframe, data: [] };
  }
}

export async function searchStocks(query: string): Promise<StockSearchResult[]> {
  const clean = query.trim();
  if (!clean || clean.length < 1) return [];

  try {
    const encoded = encodeURIComponent(clean);
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encoded}&quotesCount=10&newsCount=0`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
    });

    if (!res.ok) return [];

    const data = (await res.json()) as any;
    const quotes = data.quotes || [];

    return quotes
      .filter((q: Record<string, unknown>) => {
        const type = (q.quoteType as string)?.toUpperCase();
        return type === 'EQUITY' || type === 'ETF' || type === 'INDEX';
      })
      .map((q: Record<string, unknown>) => ({
        symbol: (q.symbol as string) || '',
        companyName: (q.longname as string) || (q.shortname as string) || (q.symbol as string),
        exchange: (q.exchDisp as string) || (q.exchange as string) || '',
        type: (q.typeDisp as string) || (q.quoteType as string) || 'Equity',
      }));
  } catch (err) {
    console.error('Error searching stocks:', err);
    return [];
  }
}
