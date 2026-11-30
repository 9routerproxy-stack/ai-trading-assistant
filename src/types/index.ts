export interface MarketIndex {
  id: string;
  name: string;
  symbol?: string;
  exchange?: string;
  value: number;
  change: number;
  changePercent: number;
  status: 'open' | 'closed' | 'pre-market' | 'after-hours';
  lastUpdated: string;
  source?: string;
  dataStatus?: 'live' | 'delayed' | 'closed' | 'unavailable';
  delayNotice?: string;
  sparklineData: number[];
}

export interface WatchlistItem {
  id: string;
  symbol: string;
  companyName: string;
  exchange?: string;
  price: number;
  change: number;
  changePercent: number;
  sparklineData: number[];
  lastUpdated: string;
  dataStatus?: 'live' | 'delayed' | 'closed' | 'unavailable';
}

export interface StockQuote {
  symbol: string;
  companyName: string;
  exchange: string;
  price: number | null;
  change: number | null;
  changePercent: number | null;
  currency: string;
  volume: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  previousClose: number | null;
  timestamp: string | null;
  source: string;
  dataStatus: 'live' | 'delayed' | 'closed' | 'unavailable';
  delayNotice?: string;
  sparklineData?: number[];
}

export interface NewsItem {
  id: string;
  headline: string;
  source: string;
  publishedAt: string;
  relatedCompany: string | null;
  symbol: string | null;
  description: string;
  url?: string;
  imageUrl?: string | null;
  relatedSymbols?: string[];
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
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  volume?: number;
}

export type DataQualityStatus = 'complete' | 'partial' | 'insufficient';

export interface EvidenceFactor {
  factor: string;
  evidence: string;
}

export interface RiskFactor {
  risk: string;
  impact: string;
}

export interface ConflictingSignal {
  signal: string;
  explanation: string;
}

export interface MarketScenario {
  description: string;
  conditions: string[];
}

export interface ReportKeyEvent {
  title: string;
  source: string;
  date?: string;
  impact: string;
  url?: string;
}

export interface ReportSource {
  title: string;
  source: string;
  url?: string;
  timestamp?: string;
  type?: 'quote' | 'historical' | 'news' | 'index';
}

export interface AIResearchReport {
  symbol: string;
  companyName: string;
  analysisTimestamp: string;
  dataTimestamp: string;
  timeframe: TimeFrame;
  dataQuality: {
    status: DataQualityStatus;
    missingData: string[];
    warnings: string[];
  };
  marketContext: {
    summary: string;
    observations: string[];
  };
  priceAnalysis: {
    summary: string;
    trend: 'bullish' | 'bearish' | 'neutral' | 'consolidating' | 'mixed';
    observations: string[];
    volatilityContext: string;
  };
  newsAnalysis: {
    summary: string;
    keyEvents: ReportKeyEvent[];
  };
  positiveFactors: EvidenceFactor[];
  negativeFactors: EvidenceFactor[];
  risks: RiskFactor[];
  conflictingSignals: ConflictingSignal[];
  scenarios: {
    positive: MarketScenario;
    neutral: MarketScenario;
    negative: MarketScenario;
  };
  fundamentalsAnalysis?: AIFundamentalsAnalysis | null;
  conclusion: {
    summary: string;
    keyEvidence: string[];
    mainUncertainty: string;
    additionalInformationNeeded: string[];
  };
  sources: ReportSource[];
}

export type FinancialPeriod = 'quarterly' | 'annual';

export interface IncomeStatementItem {
  period: string;
  periodType: string;
  totalRevenue: number | null;
  costOfRevenue: number | null;
  grossProfit: number | null;
  operatingExpenses: number | null;
  operatingIncome: number | null;
  netIncome: number | null;
  eps: number | null;
  ebitda: number | null;
}

export interface BalanceSheetItem {
  period: string;
  periodType: string;
  totalAssets: number | null;
  totalLiabilities: number | null;
  totalEquity: number | null;
  totalDebt: number | null;
  cashAndEquivalents: number | null;
  currentAssets: number | null;
  currentLiabilities: number | null;
}

export interface CashFlowItem {
  period: string;
  periodType: string;
  operatingCashFlow: number | null;
  investingCashFlow: number | null;
  financingCashFlow: number | null;
  capitalExpenditure: number | null;
  freeCashFlow: number | null;
}

export interface GrowthMetrics {
  revenueGrowthYoY: number | null;
  revenueGrowthQoQ: number | null;
  revenueGrowthDescription: string;
  netIncomeGrowthYoY: number | null;
  netIncomeGrowthQoQ: number | null;
  netIncomeGrowthDescription: string;
  epsGrowthYoY: number | null;
  epsGrowthDescription: string;
}

export type RatioCategory = 'valuation' | 'profitability' | 'health' | 'cashflow';

export interface FinancialRatioItem {
  key: string;
  name: string;
  value: number | null;
  formatted: string;
  category: RatioCategory;
  isReported: boolean;
  formula: string;
  benchmark?: string;
  interpretation?: string;
}

export interface CompanyProfile {
  symbol: string;
  companyName: string;
  exchange: string;
  sector: string | null;
  industry: string | null;
  website: string | null;
  description: string | null;
  employees: number | null;
  country: string | null;
  currency: string;
  marketCap: number | null;
  currentPrice: number | null;
}

export interface HistoricalFinancialPoint {
  period: string;
  periodType: '3M' | '12M';
  revenue: number | null;
  netIncome: number | null;
  operatingIncome: number | null;
  operatingMargin: number | null;
  netMargin: number | null;
  totalDebt: number | null;
  cashAndEquivalents: number | null;
  operatingCashFlow: number | null;
  freeCashFlow: number | null;
  eps: number | null;
}

export interface PeerComparisonItem {
  symbol: string;
  companyName: string;
  exchange: string;
  price: number | null;
  marketCap: number | null;
  peRatio: number | null;
  pbRatio: number | null;
  netMargin: number | null;
  roe: number | null;
  debtToEquity: number | null;
}

export interface PeerComparisonData {
  sector: string;
  industry: string;
  context: string;
  peers: PeerComparisonItem[];
}

export interface NormalizedFundamentals {
  symbol: string;
  companyName: string;
  profile: CompanyProfile;
  ratios: Record<RatioCategory, FinancialRatioItem[]>;
  growth: GrowthMetrics;
  incomeStatement: {
    quarterly: IncomeStatementItem[];
    annual: IncomeStatementItem[];
  };
  balanceSheet: {
    quarterly: BalanceSheetItem[];
    annual: BalanceSheetItem[];
  };
  cashFlow: {
    quarterly: CashFlowItem[];
    annual: CashFlowItem[];
  };
  history: {
    quarterly: HistoricalFinancialPoint[];
    annual: HistoricalFinancialPoint[];
  };
  peers?: PeerComparisonData | null;
  lastUpdated: string;
  source: string;
  dataStatus: 'complete' | 'partial' | 'unavailable';
}

export interface AIFundamentalsAnalysis {
  financialPerformance: {
    summary: string;
    trajectory: 'strong' | 'moderate' | 'weak' | 'declining';
    keyMetrics: string[];
  };
  growthQuality: {
    consistency: 'consistent' | 'slowing' | 'accelerating' | 'inconsistent' | 'insufficient_data';
    details: string;
  };
  profitability: {
    assessment: string;
    marginTrend: string;
    roeEvaluation: string;
  };
  financialHealth: {
    balanceSheetStrength: 'strong' | 'adequate' | 'leveraged' | 'strained';
    debtAnalysis: string;
    liquidityAnalysis: string;
  };
  cashFlowQuality: {
    qualityOfEarnings: 'high' | 'moderate' | 'low' | 'divergent';
    cashConversion: string;
  };
  valuationContext: {
    summary: string;
    peContext: string;
    pbContext: string;
    limitationsNotice: string;
  };
  fundamentalRisks: string[];
  overallSummary: string;
}

export interface AIMarketOverviewReport {
  marketTimestamp: string;
  analysisTimestamp: string;
  status: string;
  marketContext: {
    summary: string;
    observations: string[];
  };
  indicesAnalysis: Array<{
    name: string;
    symbol: string;
    value: number;
    changePercent: number;
    status: string;
    summary: string;
  }>;
  macroFactors: {
    positive: string[];
    negative: string[];
    risks: string[];
  };
  newsSummary: string;
  scenarios: {
    positive: MarketScenario;
    neutral: MarketScenario;
    negative: MarketScenario;
  };
  conclusion: {
    summary: string;
    keyEvidence: string[];
    mainUncertainty: string;
    additionalInformationNeeded: string[];
  };
  sources: ReportSource[];
}

export interface AIStatusResponse {
  configured: boolean;
  provider: string;
  model: string;
  capabilities: string[];
}
