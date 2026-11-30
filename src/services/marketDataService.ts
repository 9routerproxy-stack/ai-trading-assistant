import type { MarketIndex, WatchlistItem, StockQuote, ChartDataPoint, TimeFrame } from '@/types';

export interface MarketDataProvider {
  getIndices(refresh?: boolean): Promise<MarketIndex[]>;
  getStockPrice(symbol: string, refresh?: boolean): Promise<WatchlistItem | null>;
  getStockQuote(symbol: string, refresh?: boolean): Promise<StockQuote | null>;
  getHistoricalData(symbol: string, timeframe: TimeFrame, refresh?: boolean): Promise<ChartDataPoint[]>;
  searchStocks(query: string): Promise<{ symbol: string; companyName: string; exchange: string }[]>;
  getMarketOverview(refresh?: boolean): Promise<{ indices: MarketIndex[]; marketStatus: string; isOpen: boolean; reason: string }>;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export class RealMarketDataProvider implements MarketDataProvider {
  async getMarketOverview(refresh = false): Promise<{ indices: MarketIndex[]; marketStatus: string; isOpen: boolean; reason: string }> {
    try {
      const res = await fetch(`${API_BASE}/api/market/overview${refresh ? '?refresh=true' : ''}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch market overview: HTTP ${res.status}`);
      }
      const data = await res.json();
      return {
        indices: (data.indices || []).map((idx: any) => ({
          id: idx.id,
          name: idx.name,
          symbol: idx.symbol,
          exchange: idx.exchange,
          value: idx.value,
          change: idx.change,
          changePercent: idx.changePercent,
          status: idx.status,
          lastUpdated: idx.lastUpdated ? new Date(idx.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A',
          source: idx.source,
          dataStatus: idx.dataStatus,
          delayNotice: idx.delayNotice,
          sparklineData: idx.sparklineData || [],
        })),
        marketStatus: data.marketStatus || 'closed',
        isOpen: Boolean(data.isOpen),
        reason: data.reason || 'Market Closed',
      };
    } catch (err) {
      console.error('Error in getMarketOverview:', err);
      return {
        indices: [],
        marketStatus: 'closed',
        isOpen: false,
        reason: 'Unable to reach market data service',
      };
    }
  }

  async getIndices(refresh = false): Promise<MarketIndex[]> {
    const overview = await this.getMarketOverview(refresh);
    return overview.indices;
  }

  async getStockQuote(symbol: string, refresh = false): Promise<StockQuote | null> {
    const cleanSym = symbol.trim().toUpperCase();
    if (!cleanSym) return null;

    try {
      const res = await fetch(`${API_BASE}/api/market/quote/${encodeURIComponent(cleanSym)}${refresh ? '?refresh=true' : ''}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch stock quote: HTTP ${res.status}`);
      }
      const data = await res.json();
      return data as StockQuote;
    } catch (err) {
      console.error(`Error in getStockQuote for ${symbol}:`, err);
      return null;
    }
  }

  async getStockPrice(symbol: string, refresh = false): Promise<WatchlistItem | null> {
    const quote = await this.getStockQuote(symbol, refresh);
    if (!quote || quote.price === null) return null;

    return {
      id: quote.symbol,
      symbol: quote.symbol,
      companyName: quote.companyName,
      exchange: quote.exchange,
      price: quote.price,
      change: quote.change ?? 0,
      changePercent: quote.changePercent ?? 0,
      sparklineData: quote.sparklineData || [quote.previousClose ?? quote.price, quote.price],
      lastUpdated: quote.timestamp ? new Date(quote.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
      dataStatus: quote.dataStatus,
    };
  }

  async getHistoricalData(symbol: string, timeframe: TimeFrame, refresh = false): Promise<ChartDataPoint[]> {
    const cleanSym = symbol.trim().toUpperCase();
    if (!cleanSym) return [];

    try {
      const res = await fetch(
        `${API_BASE}/api/market/history/${encodeURIComponent(cleanSym)}?timeframe=${timeframe}${refresh ? '&refresh=true' : ''}`
      );
      if (!res.ok) {
        throw new Error(`Failed to fetch historical data: HTTP ${res.status}`);
      }
      const result = await res.json();
      return (result.data || []).map((pt: any) => ({
        timestamp: pt.timestamp,
        date: pt.date,
        value: pt.close,
        open: pt.open,
        high: pt.high,
        low: pt.low,
        close: pt.close,
        volume: pt.volume,
      }));
    } catch (err) {
      console.error(`Error in getHistoricalData for ${symbol}:`, err);
      return [];
    }
  }

  async searchStocks(query: string): Promise<{ symbol: string; companyName: string; exchange: string }[]> {
    const cleanQuery = query.trim();
    if (!cleanQuery) return [];

    try {
      const res = await fetch(`${API_BASE}/api/stocks/search?q=${encodeURIComponent(cleanQuery)}`);
      if (!res.ok) {
        return [];
      }
      const data = await res.json();
      return (data.results || []).map((item: any) => ({
        symbol: item.symbol,
        companyName: item.companyName,
        exchange: item.exchange,
      }));
    } catch (err) {
      console.error(`Error searching stocks for "${query}":`, err);
      return [];
    }
  }
}

export const marketDataService: MarketDataProvider = new RealMarketDataProvider();
