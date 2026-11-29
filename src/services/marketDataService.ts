import type { MarketIndex, WatchlistItem, ChartDataPoint, TimeFrame } from '@/types';

export interface MarketDataProvider {
  getIndices(): Promise<MarketIndex[]>;
  getStockPrice(symbol: string): Promise<WatchlistItem | null>;
  getHistoricalData(symbol: string, timeframe: TimeFrame): Promise<ChartDataPoint[]>;
  searchStocks(query: string): Promise<{ symbol: string; companyName: string; exchange: string }[]>;
}

export class DemoMarketDataProvider implements MarketDataProvider {
  async getIndices(): Promise<MarketIndex[]> {
    console.log('No market data provider configured');
    return [];
  }

  async getStockPrice(_symbol: string): Promise<WatchlistItem | null> {
    console.log('No market data provider configured');
    return null;
  }

  async getHistoricalData(_symbol: string, _timeframe: TimeFrame): Promise<ChartDataPoint[]> {
    console.log('No market data provider configured');
    return [];
  }

  async searchStocks(_query: string): Promise<{ symbol: string; companyName: string; exchange: string }[]> {
    console.log('No market data provider configured');
    return [];
  }
}

export const marketDataService: MarketDataProvider = new DemoMarketDataProvider();
