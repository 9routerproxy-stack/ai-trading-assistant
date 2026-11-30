import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Search,
  ExternalLink,
  Clock,
  Layers,
  ShieldAlert,
  Scale,
  Compass,
  BookOpen,
  ArrowRight,
  Info,
  KeyRound,
} from 'lucide-react';
import { SectionCard, Badge } from '@/components/ui';
import { aiService } from '@/services/aiService';
import type {
  AIResearchReport,
  AIMarketOverviewReport,
  AIStatusResponse,
  TimeFrame,
} from '@/types';

const POPULAR_STOCKS = [
  { symbol: 'RELIANCE', name: 'Reliance Industries' },
  { symbol: 'TCS', name: 'Tata Consultancy' },
  { symbol: 'INFY', name: 'Infosys' },
  { symbol: 'HDFCBANK', name: 'HDFC Bank' },
  { symbol: 'ICICIBANK', name: 'ICICI Bank' },
  { symbol: 'SBIN', name: 'State Bank of India' },
  { symbol: 'TATAMOTORS', name: 'Tata Motors' },
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel' },
];

const TIMEFRAMES: TimeFrame[] = ['1D', '1W', '1M', '3M', '6M', '1Y'];

export function AIAnalysisPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Mode: stock or market
  const [mode, setMode] = useState<'stock' | 'market'>('stock');

  // Input states
  const [symbol, setSymbol] = useState(searchParams.get('symbol') || 'RELIANCE');
  const [timeframe, setTimeframe] = useState<TimeFrame>(
    (searchParams.get('timeframe') as TimeFrame) || '1M'
  );

  // AI backend status
  const [aiStatus, setAiStatus] = useState<AIStatusResponse | null>(null);

  // Execution states
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(1);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  // Result reports
  const [stockReport, setStockReport] = useState<AIResearchReport | null>(null);
  const [marketReport, setMarketReport] = useState<AIMarketOverviewReport | null>(null);

  // Check backend AI status on mount
  useEffect(() => {
    aiService.getStatus().then(setAiStatus);
  }, []);

  // Sync symbol from search params if present
  useEffect(() => {
    const symParam = searchParams.get('symbol');
    if (symParam && symParam !== symbol) {
      setSymbol(symParam.toUpperCase());
    }
  }, [searchParams, symbol]);

  // Loading step progression animation
  useEffect(() => {
    if (!loading) {
      setLoadingStep(1);
      return;
    }
    const t1 = setTimeout(() => setLoadingStep(2), 2000);
    const t2 = setTimeout(() => setLoadingStep(3), 5000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [loading]);

  // Run stock analysis
  const handleAnalyzeStock = async (e?: React.FormEvent, refresh = false) => {
    if (e) e.preventDefault();
    const cleanSym = symbol.trim().toUpperCase();
    if (!cleanSym) return;

    setLoading(true);
    setError(null);

    // Update query params
    setSearchParams({ symbol: cleanSym, timeframe });

    const res = await aiService.analyzeStock(cleanSym, timeframe, refresh);
    setLoading(false);

    if (res.success && res.data) {
      setStockReport(res.data);
      setError(null);
    } else {
      setError(
        res.error || {
          code: 'UNKNOWN_ERROR',
          message: 'An error occurred while generating the research report.',
        }
      );
    }
  };

  // Run market analysis
  const handleAnalyzeMarket = async (refresh = false) => {
    setLoading(true);
    setError(null);

    const res = await aiService.analyzeMarket(timeframe, refresh);
    setLoading(false);

    if (res.success && res.data) {
      setMarketReport(res.data);
      setError(null);
    } else {
      setError(
        res.error || {
          code: 'UNKNOWN_ERROR',
          message: 'An error occurred while analyzing the broader market.',
        }
      );
    }
  };

  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Disclaimer Banner */}
      <div className="bg-surface-secondary border border-border-primary rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-accent-amber mt-0.5 shrink-0" />
        <div className="text-xs text-text-secondary leading-relaxed">
          <strong className="text-text-primary font-medium">Educational Market Research: </strong>
          This AI intelligence engine synthesizes real-time quotes, historical price action, and verified news feeds. It is strictly informational and does not provide financial advice, buy/sell/hold ratings, or target price forecasts.
        </div>
      </div>

      {/* Missing API Key Warning if not configured */}
      {aiStatus && !aiStatus.configured && (
        <div className="bg-accent-amber-dim/30 border border-accent-amber/40 rounded-xl p-5">
          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-lg bg-accent-amber/20 flex items-center justify-center shrink-0 mt-0.5">
              <KeyRound className="w-5 h-5 text-accent-amber" />
            </div>
            <div className="space-y-2 flex-1">
              <h4 className="text-sm font-semibold text-text-primary">
                Anthropic Claude API Key Required
              </h4>
              <p className="text-xs text-text-secondary leading-relaxed">
                The Claude AI intelligence engine operates entirely on the backend to safeguard your credentials. To enable live AI research reports, add your Anthropic API key to the backend{' '}
                <code className="px-1.5 py-0.5 rounded bg-surface-tertiary font-mono text-accent-amber">
                  .env
                </code>{' '}
                file:
              </p>
              <div className="p-3 bg-surface-primary rounded-lg border border-border-primary font-mono text-xs text-text-muted overflow-x-auto">
                ANTHROPIC_API_KEY=your_api_key_here<br />
                ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
              </div>
              <p className="text-[11px] text-text-muted">
                Your key is never exposed to frontend bundles, logs, or network responses.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Analysis Controls Card */}
      <SectionCard
        title="Claude AI Research Engine"
        headerRight={
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setMode('stock');
                setError(null);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                mode === 'stock'
                  ? 'bg-accent-blue/20 text-accent-blue border border-accent-blue/30'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Stock Research
            </button>
            <button
              onClick={() => {
                setMode('market');
                setError(null);
                if (!marketReport && !loading) {
                  handleAnalyzeMarket();
                }
              }}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                mode === 'market'
                  ? 'bg-accent-blue/20 text-accent-blue border border-accent-blue/30'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Market Overview
            </button>
          </div>
        }
      >
        {mode === 'stock' ? (
          <form onSubmit={(e) => handleAnalyzeStock(e, false)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              {/* Symbol Input */}
              <div className="md:col-span-5 space-y-1.5">
                <label className="text-xs font-medium text-text-secondary block">
                  Stock Symbol (NSE / BSE)
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                    placeholder="e.g. RELIANCE, TCS, INFY"
                    className="w-full bg-surface-tertiary border border-border-primary rounded-lg pl-9 pr-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-blue uppercase font-medium"
                  />
                </div>
              </div>

              {/* Timeframe Selector */}
              <div className="md:col-span-4 space-y-1.5">
                <label className="text-xs font-medium text-text-secondary block">
                  Analysis Horizon
                </label>
                <div className="flex rounded-lg border border-border-primary p-0.5 bg-surface-tertiary">
                  {TIMEFRAMES.map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setTimeframe(tf)}
                      className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        timeframe === tf
                          ? 'bg-surface-primary text-text-primary shadow-xs'
                          : 'text-text-muted hover:text-text-secondary'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={loading || !symbol.trim()}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-accent-blue hover:bg-accent-blue/90 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium transition-all shadow-sm"
                >
                  {loading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Synthesizing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Analyze with Claude</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick stock chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border-primary/50">
              <span className="text-[11px] text-text-muted">Popular Indian Equities:</span>
              {POPULAR_STOCKS.map((s) => (
                <button
                  key={s.symbol}
                  type="button"
                  onClick={() => {
                    setSymbol(s.symbol);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    symbol === s.symbol
                      ? 'bg-accent-blue/15 text-accent-blue border border-accent-blue/30'
                      : 'bg-surface-tertiary/60 text-text-secondary hover:bg-surface-tertiary border border-border-primary/40'
                  }`}
                >
                  {s.symbol}
                </button>
              ))}
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-medium text-text-primary">
                Indian Macro & Equity Market Overview
              </h4>
              <p className="text-xs text-text-muted mt-0.5">
                Analyzes NIFTY 50, SENSEX, BANK NIFTY benchmarks along with headline financial news.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex rounded-lg border border-border-primary p-0.5 bg-surface-tertiary">
                {(['1D', '1W', '1M'] as TimeFrame[]).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => {
                      setTimeframe(tf);
                      handleAnalyzeMarket(false);
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      timeframe === tf
                        ? 'bg-surface-primary text-text-primary'
                        : 'text-text-muted hover:text-text-secondary'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
              <button
                onClick={() => handleAnalyzeMarket(true)}
                disabled={loading}
                className="flex items-center gap-2 py-1.5 px-4 rounded-lg bg-accent-blue hover:bg-accent-blue/90 disabled:opacity-50 text-white text-xs font-medium"
              >
                {loading ? (
                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Refresh Overview</span>
              </button>
            </div>
          </div>
        )}
      </SectionCard>

      {/* Loading Progress State */}
      {loading && (
        <div className="bg-surface-secondary border border-border-primary rounded-xl p-8 flex flex-col items-center justify-center space-y-4">
          <div className="w-10 h-10 border-3 border-border-primary border-t-accent-blue rounded-full animate-spin" />
          <div className="text-center space-y-1">
            <h4 className="text-sm font-semibold text-text-primary">
              {loadingStep === 1 && 'Step 1/3: Gathering Real Market Data & Candlestick Series...'}
              {loadingStep === 2 && 'Step 2/3: Filtering Corporate News & Broader Market Indices...'}
              {loadingStep === 3 && 'Step 3/3: Claude AI Synthesizing Evidence & Generating Report...'}
            </h4>
            <p className="text-xs text-text-muted">
              {loadingStep === 1 && 'Querying live NSE/BSE feeds for accurate prices and volume.'}
              {loadingStep === 2 && 'Extracting company-specific headlines and index breadth.'}
              {loadingStep === 3 && 'Evaluating trend structure, conflicting signals, and probability scenarios.'}
            </p>
          </div>
          <div className="w-64 bg-surface-tertiary h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-accent-blue h-full transition-all duration-700 ease-out"
              style={{ width: `${(loadingStep / 3) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Error State Banner */}
      {!loading && error && (
        <div className="bg-accent-red-dim/30 border border-accent-red/40 rounded-xl p-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-accent-red shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-accent-red">Analysis Request Failed</h4>
              <p className="text-xs text-text-secondary mt-1">{error.message}</p>
              {error.code === 'MISSING_API_KEY' && (
                <p className="text-xs text-text-muted mt-2">
                  Configure <code className="font-mono text-accent-amber">ANTHROPIC_API_KEY</code> in backend .env to run live AI models.
                </p>
              )}
            </div>
          </div>
          <button
            onClick={() => (mode === 'stock' ? handleAnalyzeStock(undefined, true) : handleAnalyzeMarket(true))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-tertiary hover:bg-surface-hover text-xs font-medium text-text-primary shrink-0 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Initial Empty State */}
      {!loading && !error && !stockReport && !marketReport && (
        <div className="bg-surface-secondary border border-border-primary rounded-xl p-12 text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-surface-tertiary flex items-center justify-center mb-4">
            <BookOpen className="w-7 h-7 text-text-muted" />
          </div>
          <h3 className="text-base font-semibold text-text-primary">
            Ready for Evidence-Based Market Research
          </h3>
          <p className="text-xs text-text-muted max-w-md mt-1.5 leading-relaxed">
            Select an Indian equity ticker above (such as RELIANCE, TCS, or INFY) and click{' '}
            <strong className="text-text-primary">Analyze with Claude</strong> to run a comprehensive, multi-angle research report grounded in verified market data and current financial news.
          </p>
          <div className="flex items-center gap-2 mt-6">
            <button
              onClick={() => handleAnalyzeStock(undefined, false)}
              className="px-4 py-2 text-xs font-medium bg-accent-blue text-white rounded-lg hover:bg-accent-blue/90 transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Analyze RELIANCE (1M)</span>
            </button>
            <button
              onClick={() => {
                setMode('market');
                handleAnalyzeMarket();
              }}
              className="px-4 py-2 text-xs font-medium bg-surface-tertiary hover:bg-surface-hover text-text-primary rounded-lg transition-colors"
            >
              View Market Overview
            </button>
          </div>
        </div>
      )}

      {/* STOCK RESEARCH REPORT DISPLAY */}
      {!loading && mode === 'stock' && stockReport && (
        <div className="space-y-6">
          {/* Report Header Card */}
          <div className="bg-surface-secondary border border-border-primary rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl font-bold text-text-primary">
                    {stockReport.companyName}
                  </h2>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-tertiary text-text-muted border border-border-primary">
                    {stockReport.symbol}
                  </span>
                  <Badge
                    variant={
                      stockReport.dataQuality.status === 'complete'
                        ? 'green'
                        : stockReport.dataQuality.status === 'partial'
                        ? 'amber'
                        : 'red'
                    }
                  >
                    {stockReport.dataQuality.status.toUpperCase()} DATA
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted mt-2">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Analysis: {new Date(stockReport.analysisTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span>•</span>
                  <span>Horizon: {stockReport.timeframe}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5" />
                    Feed: {stockReport.sources[0]?.source || 'Yahoo Finance'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleAnalyzeStock(undefined, true)}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-primary bg-surface-tertiary hover:bg-surface-hover text-xs font-medium text-text-primary transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Analysis</span>
                </button>
              </div>
            </div>

            {/* Warnings or Data Gaps if present */}
            {stockReport.dataQuality.warnings.length > 0 && (
              <div className="mt-4 pt-3 border-t border-border-primary/60 flex flex-wrap items-center gap-2">
                <Info className="w-3.5 h-3.5 text-accent-amber shrink-0" />
                <span className="text-[11px] text-text-muted">Feed Notices:</span>
                {stockReport.dataQuality.warnings.map((w, i) => (
                  <span
                    key={i}
                    className="text-[11px] px-2 py-0.5 rounded bg-surface-tertiary text-text-secondary"
                  >
                    {w}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Grid: 1. Market Context & 2. Price Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Market Context */}
            <SectionCard
              title="1. Market Context"
              headerRight={
                <span className="text-xs text-text-muted flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" />
                  Macro Background
                </span>
              }
            >
              <div className="space-y-3">
                <p className="text-xs text-text-secondary leading-relaxed">
                  {stockReport.marketContext.summary}
                </p>
                <div className="space-y-1.5 pt-2 border-t border-border-primary/50">
                  <span className="text-[11px] font-semibold text-text-primary block">
                    Macro Observations:
                  </span>
                  <ul className="space-y-1">
                    {stockReport.marketContext.observations.map((obs, i) => (
                      <li key={i} className="text-xs text-text-secondary flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-blue shrink-0 mt-1.5" />
                        <span>{obs}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </SectionCard>

            {/* 2. Price & Trend Analysis */}
            <SectionCard
              title="2. Price & Trend Analysis"
              headerRight={
                <Badge
                  variant={
                    stockReport.priceAnalysis.trend === 'bullish'
                      ? 'green'
                      : stockReport.priceAnalysis.trend === 'bearish'
                      ? 'red'
                      : 'neutral'
                  }
                >
                  {stockReport.priceAnalysis.trend.toUpperCase()} TREND
                </Badge>
              }
            >
              <div className="space-y-3">
                <p className="text-xs text-text-secondary leading-relaxed">
                  {stockReport.priceAnalysis.summary}
                </p>
                <div className="p-2.5 rounded-lg bg-surface-tertiary/40 border border-border-primary/50 text-xs text-text-secondary">
                  <strong className="text-text-primary block mb-0.5 font-medium">Volatility Context:</strong>
                  {stockReport.priceAnalysis.volatilityContext}
                </div>
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-text-primary block">
                    Observed Price Patterns:
                  </span>
                  <ul className="space-y-1">
                    {stockReport.priceAnalysis.observations.map((obs, i) => (
                      <li key={i} className="text-xs text-text-secondary flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-green shrink-0 mt-1.5" />
                        <span>{obs}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </SectionCard>
          </div>

          {/* 3. News Analysis Card */}
          <SectionCard
            title="3. Financial News Analysis & Events"
            headerRight={
              <span className="text-xs text-text-muted">
                {stockReport.newsAnalysis.keyEvents.length} events synthesized
              </span>
            }
          >
            <div className="space-y-4">
              <p className="text-xs text-text-secondary leading-relaxed">
                {stockReport.newsAnalysis.summary}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-border-primary/50">
                {stockReport.newsAnalysis.keyEvents.map((evt, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg bg-surface-tertiary/40 border border-border-primary/60 flex flex-col justify-between space-y-2"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h5 className="text-xs font-semibold text-text-primary line-clamp-2">
                          {evt.title}
                        </h5>
                        {evt.url && (
                          <a
                            href={evt.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-text-muted hover:text-accent-blue shrink-0 p-0.5"
                            title="Open original article"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <p className="text-[11px] text-text-muted mt-1 leading-snug">
                        {evt.impact}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-text-muted pt-1 border-t border-border-primary/30">
                      <span>Source: {evt.source}</span>
                      {evt.date && <span>{evt.date}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </SectionCard>

          {/* 4. Fundamentals & Financial Health Analysis (if available) */}
          {stockReport.fundamentalsAnalysis && (
            <SectionCard
              title="4. Company Fundamentals & Financial Health (Claude AI Research)"
              headerRight={
                <span className="text-xs text-text-muted flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-accent-blue" />
                  Grounded Financial Statements
                </span>
              }
            >
              <div className="space-y-5">
                {/* Status Badges Row */}
                <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-surface-tertiary/40 border border-border-primary/50">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-text-muted">Trajectory:</span>
                    <Badge
                      variant={
                        stockReport.fundamentalsAnalysis.financialPerformance.trajectory === 'strong'
                          ? 'green'
                          : stockReport.fundamentalsAnalysis.financialPerformance.trajectory === 'moderate'
                          ? 'blue'
                          : stockReport.fundamentalsAnalysis.financialPerformance.trajectory === 'weak'
                          ? 'amber'
                          : 'red'
                      }
                    >
                      {stockReport.fundamentalsAnalysis.financialPerformance.trajectory.toUpperCase()}
                    </Badge>
                  </div>

                  <span className="text-border-primary">•</span>

                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-text-muted">Growth:</span>
                    <Badge
                      variant={
                        stockReport.fundamentalsAnalysis.growthQuality.consistency === 'accelerating' ||
                        stockReport.fundamentalsAnalysis.growthQuality.consistency === 'consistent'
                          ? 'green'
                          : stockReport.fundamentalsAnalysis.growthQuality.consistency === 'slowing'
                          ? 'amber'
                          : 'red'
                      }
                    >
                      {stockReport.fundamentalsAnalysis.growthQuality.consistency.toUpperCase()}
                    </Badge>
                  </div>

                  <span className="text-border-primary">•</span>

                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-text-muted">Solvency:</span>
                    <Badge
                      variant={
                        stockReport.fundamentalsAnalysis.financialHealth.balanceSheetStrength === 'strong'
                          ? 'green'
                          : stockReport.fundamentalsAnalysis.financialHealth.balanceSheetStrength === 'adequate'
                          ? 'blue'
                          : stockReport.fundamentalsAnalysis.financialHealth.balanceSheetStrength === 'leveraged'
                          ? 'amber'
                          : 'red'
                      }
                    >
                      {stockReport.fundamentalsAnalysis.financialHealth.balanceSheetStrength.toUpperCase()}
                    </Badge>
                  </div>

                  <span className="text-border-primary">•</span>

                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-text-muted">Earnings Quality:</span>
                    <Badge
                      variant={
                        stockReport.fundamentalsAnalysis.cashFlowQuality.qualityOfEarnings === 'high'
                          ? 'green'
                          : stockReport.fundamentalsAnalysis.cashFlowQuality.qualityOfEarnings === 'moderate'
                          ? 'blue'
                          : 'red'
                      }
                    >
                      {stockReport.fundamentalsAnalysis.cashFlowQuality.qualityOfEarnings.toUpperCase()}
                    </Badge>
                  </div>
                </div>

                {/* Key Metrics Chips */}
                {stockReport.fundamentalsAnalysis.financialPerformance.keyMetrics.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {stockReport.fundamentalsAnalysis.financialPerformance.keyMetrics.map((km, i) => (
                      <span
                        key={i}
                        className="text-xs px-2.5 py-1 rounded-lg bg-surface-tertiary border border-border-primary/60 text-text-primary font-medium"
                      >
                        {km}
                      </span>
                    ))}
                  </div>
                )}

                {/* 2-Column Synthesis Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Left Column: Performance, Growth & Cash Flow */}
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-surface-tertiary/20 border border-border-primary/50 space-y-1.5">
                      <h4 className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-accent-green" />
                        Financial Performance Trajectory
                      </h4>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {stockReport.fundamentalsAnalysis.financialPerformance.summary}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-surface-tertiary/20 border border-border-primary/50 space-y-1.5">
                      <h4 className="text-xs font-semibold text-text-primary">
                        Growth Quality & Consistency
                      </h4>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {stockReport.fundamentalsAnalysis.growthQuality.details}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-surface-tertiary/20 border border-border-primary/50 space-y-1.5">
                      <h4 className="text-xs font-semibold text-text-primary">
                        Cash Flow Conversion & Earnings Quality
                      </h4>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {stockReport.fundamentalsAnalysis.cashFlowQuality.cashConversion}
                      </p>
                    </div>
                  </div>

                  {/* Right Column: Profitability, Solvency & Valuation */}
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-surface-tertiary/20 border border-border-primary/50 space-y-1.5">
                      <h4 className="text-xs font-semibold text-text-primary">
                        Profitability & Operational Margins
                      </h4>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {stockReport.fundamentalsAnalysis.profitability.assessment}
                      </p>
                      <div className="text-[11px] text-text-muted pt-1 border-t border-border-primary/40 space-y-0.5">
                        <p>Margin Trend: {stockReport.fundamentalsAnalysis.profitability.marginTrend}</p>
                        <p>Capital Efficiency: {stockReport.fundamentalsAnalysis.profitability.roeEvaluation}</p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-surface-tertiary/20 border border-border-primary/50 space-y-1.5">
                      <h4 className="text-xs font-semibold text-text-primary">
                        Balance Sheet & Debt Evaluation
                      </h4>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {stockReport.fundamentalsAnalysis.financialHealth.debtAnalysis}
                      </p>
                      <p className="text-[11px] text-text-muted pt-1 border-t border-border-primary/40">
                        Liquidity: {stockReport.fundamentalsAnalysis.financialHealth.liquidityAnalysis}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-surface-tertiary/20 border border-border-primary/50 space-y-1.5">
                      <h4 className="text-xs font-semibold text-text-primary">
                        Valuation Context & Multiple Limitations
                      </h4>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {stockReport.fundamentalsAnalysis.valuationContext.summary}
                      </p>
                      <div className="text-[11px] text-text-muted pt-1 border-t border-border-primary/40 space-y-0.5">
                        <p>Multiples: {stockReport.fundamentalsAnalysis.valuationContext.peContext} | {stockReport.fundamentalsAnalysis.valuationContext.pbContext}</p>
                        <p className="text-accent-amber/90 italic">{stockReport.fundamentalsAnalysis.valuationContext.limitationsNotice}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Fundamental Risks List */}
                {stockReport.fundamentalsAnalysis.fundamentalRisks.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-accent-red-dim/15 border border-accent-red/25 space-y-2">
                    <h4 className="text-xs font-semibold text-accent-red flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Specific Fundamental & Balance Sheet Risks (Data-Citing)
                    </h4>
                    <ul className="space-y-1.5 text-xs text-text-secondary pl-1">
                      {stockReport.fundamentalsAnalysis.fundamentalRisks.map((r, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-accent-red font-bold">•</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Overall Synthesis Summary */}
                <div className="p-4 rounded-xl bg-surface-tertiary/40 border border-border-primary/60">
                  <h4 className="text-xs font-semibold text-text-primary mb-1">
                    Fundamental Research Synthesis
                  </h4>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {stockReport.fundamentalsAnalysis.overallSummary}
                  </p>
                </div>
              </div>
            </SectionCard>
          )}

          {/* 5. Positive vs Negative Factors (2-Column Grid) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Positive Factors */}
            <SectionCard
              title="4. Positive Factors (Grounded Evidence)"
              headerRight={
                <span className="flex items-center gap-1 text-xs text-accent-green">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Supportive Evidence
                </span>
              }
            >
              <div className="space-y-2.5">
                {stockReport.positiveFactors.map((item, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg bg-accent-green-dim/20 border border-accent-green/20 space-y-1"
                  >
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-accent-green shrink-0 mt-0.5" />
                      <div>
                        <h5 className="text-xs font-semibold text-text-primary">{item.factor}</h5>
                        <p className="text-[11px] text-text-secondary mt-0.5 leading-relaxed">
                          <strong className="text-accent-green font-medium">Evidence: </strong>
                          {item.evidence}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* Negative Factors */}
            <SectionCard
              title="5. Negative Factors (Grounded Evidence)"
              headerRight={
                <span className="flex items-center gap-1 text-xs text-accent-red">
                  <TrendingDown className="w-3.5 h-3.5" />
                  Headwinds
                </span>
              }
            >
              <div className="space-y-2.5">
                {stockReport.negativeFactors.map((item, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg bg-accent-red-dim/20 border border-accent-red/20 space-y-1"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-accent-red shrink-0 mt-0.5" />
                      <div>
                        <h5 className="text-xs font-semibold text-text-primary">{item.factor}</h5>
                        <p className="text-[11px] text-text-secondary mt-0.5 leading-relaxed">
                          <strong className="text-accent-red font-medium">Evidence: </strong>
                          {item.evidence}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>

          {/* 6. Risks & 7. Conflicting Signals */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Risk Factors */}
            <SectionCard
              title="6. Risk Factors & Limitations"
              headerRight={
                <span className="flex items-center gap-1 text-xs text-accent-amber">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Uncertainty Matrix
                </span>
              }
            >
              <div className="space-y-2.5">
                {stockReport.risks.map((r, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg bg-surface-tertiary/40 border border-border-primary/60 space-y-1"
                  >
                    <h5 className="text-xs font-semibold text-text-primary">{r.risk}</h5>
                    <p className="text-[11px] text-text-muted leading-relaxed">
                      <span className="text-text-secondary font-medium">Potential Impact: </span>
                      {r.impact}
                    </p>
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* Conflicting Signals */}
            <SectionCard
              title="7. Conflicting Signals & Divergences"
              headerRight={
                <span className="flex items-center gap-1 text-xs text-text-muted">
                  <Scale className="w-3.5 h-3.5" />
                  Price vs News
                </span>
              }
            >
              <div className="space-y-2.5">
                {stockReport.conflictingSignals.map((cs, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg bg-surface-tertiary/40 border border-border-primary/60 space-y-1"
                  >
                    <h5 className="text-xs font-semibold text-text-primary">{cs.signal}</h5>
                    <p className="text-[11px] text-text-muted leading-relaxed">
                      {cs.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>

          {/* 8. Scenario Analysis (3 Columns) */}
          <SectionCard
            title="8. Scenario Analysis (Educational Possibilities)"
            headerRight={
              <span className="text-xs text-text-muted">
                Conditional Catalysts • Not Price Targets
              </span>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Positive Scenario */}
              <div className="p-4 rounded-xl bg-accent-green-dim/15 border border-accent-green/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-bold text-accent-green uppercase tracking-wide">
                    Positive Scenario
                  </h5>
                  <TrendingUp className="w-4 h-4 text-accent-green" />
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  {stockReport.scenarios.positive.description}
                </p>
                <div className="pt-2 border-t border-accent-green/15 space-y-1">
                  <span className="text-[10px] uppercase font-semibold text-text-muted block">
                    Catalyst Conditions:
                  </span>
                  <ul className="space-y-1">
                    {stockReport.scenarios.positive.conditions.map((c, i) => (
                      <li key={i} className="text-[11px] text-text-secondary flex items-start gap-1.5">
                        <ArrowRight className="w-3 h-3 text-accent-green shrink-0 mt-0.5" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Neutral Scenario */}
              <div className="p-4 rounded-xl bg-surface-tertiary/40 border border-border-primary/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-bold text-text-primary uppercase tracking-wide">
                    Neutral Scenario
                  </h5>
                  <Scale className="w-4 h-4 text-text-muted" />
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  {stockReport.scenarios.neutral.description}
                </p>
                <div className="pt-2 border-t border-border-primary/40 space-y-1">
                  <span className="text-[10px] uppercase font-semibold text-text-muted block">
                    Catalyst Conditions:
                  </span>
                  <ul className="space-y-1">
                    {stockReport.scenarios.neutral.conditions.map((c, i) => (
                      <li key={i} className="text-[11px] text-text-secondary flex items-start gap-1.5">
                        <ArrowRight className="w-3 h-3 text-text-muted shrink-0 mt-0.5" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Negative Scenario */}
              <div className="p-4 rounded-xl bg-accent-red-dim/15 border border-accent-red/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-bold text-accent-red uppercase tracking-wide">
                    Negative Scenario
                  </h5>
                  <TrendingDown className="w-4 h-4 text-accent-red" />
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  {stockReport.scenarios.negative.description}
                </p>
                <div className="pt-2 border-t border-accent-red/15 space-y-1">
                  <span className="text-[10px] uppercase font-semibold text-text-muted block">
                    Catalyst Conditions:
                  </span>
                  <ul className="space-y-1">
                    {stockReport.scenarios.negative.conditions.map((c, i) => (
                      <li key={i} className="text-[11px] text-text-secondary flex items-start gap-1.5">
                        <ArrowRight className="w-3 h-3 text-accent-red shrink-0 mt-0.5" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* 9. Final AI Conclusion */}
          <SectionCard
            title="9. AI Research Summary & Synthesis"
            headerRight={
              <span className="text-xs text-accent-blue font-medium flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Balanced Conclusion
              </span>
            }
          >
            <div className="space-y-4">
              <p className="text-sm text-text-primary leading-relaxed font-normal">
                {stockReport.conclusion.summary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-border-primary/50">
                {/* Key Evidence */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-text-primary block">
                    Strongest Supporting Evidence:
                  </span>
                  <ul className="space-y-1">
                    {stockReport.conclusion.keyEvidence.map((ev, i) => (
                      <li key={i} className="text-xs text-text-secondary flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-green shrink-0 mt-1.5" />
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Main Uncertainty */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-text-primary block">
                    Main Uncertainty:
                  </span>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {stockReport.conclusion.mainUncertainty}
                  </p>
                </div>

                {/* Additional Information Needed */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-text-primary block">
                    Additional Information Needed:
                  </span>
                  <ul className="space-y-1">
                    {stockReport.conclusion.additionalInformationNeeded.map((info, i) => (
                      <li key={i} className="text-xs text-text-secondary flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-amber shrink-0 mt-1.5" />
                        <span>{info}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* 10. Data Grounding & Sources */}
          <SectionCard
            title="10. Data Grounding & Source Verification"
            headerRight={
              <span className="text-xs text-text-muted">
                {stockReport.sources.length} Verified Sources Grounded
              </span>
            }
          >
            <div className="space-y-2">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border-primary text-text-muted text-[11px]">
                      <th className="pb-2 font-medium">Source / Feed</th>
                      <th className="pb-2 font-medium">Type</th>
                      <th className="pb-2 font-medium">Timestamp</th>
                      <th className="pb-2 font-medium text-right">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-primary/40">
                    {stockReport.sources.map((s, i) => (
                      <tr key={i} className="hover:bg-surface-tertiary/20">
                        <td className="py-2.5 pr-4 text-text-primary font-medium">
                          {s.url ? (
                            <a
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-accent-blue inline-flex items-center gap-1.5"
                            >
                              <span>{s.title}</span>
                              <ExternalLink className="w-3 h-3 text-text-muted" />
                            </a>
                          ) : (
                            <span>{s.title}</span>
                          )}
                          <span className="block text-[10px] text-text-muted font-normal">
                            {s.source}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-text-muted capitalize">
                          {s.type || 'data'}
                        </td>
                        <td className="py-2.5 pr-4 text-text-muted tabular-nums">
                          {s.timestamp ? new Date(s.timestamp).toLocaleString() : 'Recent'}
                        </td>
                        <td className="py-2.5 text-right">
                          <span className="inline-flex items-center gap-1 text-[11px] text-accent-green">
                            <CheckCircle2 className="w-3 h-3" />
                            Grounded
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </SectionCard>
        </div>
      )}

      {/* MARKET OVERVIEW REPORT DISPLAY */}
      {!loading && mode === 'market' && marketReport && (
        <div className="space-y-6">
          <div className="bg-surface-secondary border border-border-primary rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-text-primary">
                  Indian Equity & Macro Market Synthesis
                </h2>
                <p className="text-xs text-text-muted mt-1">
                  Analysis Timestamp: {new Date(marketReport.analysisTimestamp).toLocaleString()} • Market Session: <span className="capitalize">{marketReport.status}</span>
                </p>
              </div>
              <button
                onClick={() => handleAnalyzeMarket(true)}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-primary bg-surface-tertiary hover:bg-surface-hover text-xs font-medium text-text-primary transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Overview</span>
              </button>
            </div>
          </div>

          {/* Indices Analysis Grid */}
          <SectionCard title="Benchmark Indices Synthesis">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {marketReport.indicesAnalysis.map((idx, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-surface-tertiary/40 border border-border-primary/60 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-bold text-text-primary">{idx.name}</h5>
                    <Badge variant={idx.changePercent >= 0 ? 'green' : 'red'}>
                      {idx.changePercent >= 0 ? '+' : ''}{idx.changePercent.toFixed(2)}%
                    </Badge>
                  </div>
                  <p className="text-lg font-bold text-text-primary tabular-nums">
                    {idx.value > 0 ? idx.value.toLocaleString('en-IN') : 'N/A'}
                  </p>
                  <p className="text-[11px] text-text-muted leading-relaxed">{idx.summary}</p>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Macro Factors: Positive vs Negative vs Risks */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <SectionCard title="Macro Tailwinds">
              <ul className="space-y-2">
                {marketReport.macroFactors.positive.map((p, i) => (
                  <li key={i} className="text-xs text-text-secondary flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-accent-green shrink-0 mt-0.5" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </SectionCard>

            <SectionCard title="Macro Headwinds">
              <ul className="space-y-2">
                {marketReport.macroFactors.negative.map((n, i) => (
                  <li key={i} className="text-xs text-text-secondary flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-accent-red shrink-0 mt-0.5" />
                    <span>{n}</span>
                  </li>
                ))}
              </ul>
            </SectionCard>

            <SectionCard title="Systemic Risks">
              <ul className="space-y-2">
                {marketReport.macroFactors.risks.map((r, i) => (
                  <li key={i} className="text-xs text-text-secondary flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-accent-amber shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          </div>

          {/* News Summary & Conclusion */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SectionCard title="Financial News Synthesis">
              <p className="text-xs text-text-secondary leading-relaxed">
                {marketReport.newsSummary}
              </p>
            </SectionCard>

            <SectionCard title="Macro Research Conclusion">
              <div className="space-y-2">
                <p className="text-xs text-text-primary leading-relaxed">
                  {marketReport.conclusion.summary}
                </p>
                <div className="pt-2 border-t border-border-primary/40 text-[11px] text-text-muted space-y-1">
                  <div>
                    <strong className="text-text-secondary">Key Uncertainty: </strong>
                    {marketReport.conclusion.mainUncertainty}
                  </div>
                </div>
              </div>
            </SectionCard>
          </div>
        </div>
      )}
    </div>
  );
}
