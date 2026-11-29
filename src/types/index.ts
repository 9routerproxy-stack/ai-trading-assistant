export interface MarketIndex {
  id: string;
  name: string;
  value: number;
  change: number;
  changePercent: number;
  status: 'open' | 'closed' | 'pre-market' | 'after-hours';
  lastUpdated: string;
  sparklineData: number[];
}

export interface WatchlistItem {
  id: string;
  symbol: string;
  companyName: string;
  price: number;
  change: number;
  changePercent: number;
  sparklineData: number[];
  lastUpdated: string;
}

export interface NewsItem {
  id: string;
  headline: string;
  source: string;
  publishedAt: string;
  relatedCompany: string | null;
  symbol: string | null;
  description: string;
  sentiment: 'positive' | 'negative' | 'neutral' | 'mixed' | 'not-analyzed';
}

export interface AIInsight {
  id: string;
  title: string;
  content: string;
  category: 'market-overview' | 'stock-analysis' | 'trend' | 'risk' | 'sentiment' | 'news-summary';
  timestamp: string;
  confidence: 'high' | 'medium' | 'low' | null;
  sources: string[];
}

export interface StockAnalysisRequest {
  symbol: string;
  companyName: string;
  exchange: string | null;
}

export type TimeFrame = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y';

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  path: string;
}

export interface ChartDataPoint {
  timestamp: number;
  value: number;
  date: string;
}
