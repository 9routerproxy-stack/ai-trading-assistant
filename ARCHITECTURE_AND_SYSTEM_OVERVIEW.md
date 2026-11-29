# AI Trading Assistant — System Architecture & Implementation Guide

> **Live Architecture Diagram (Excalidraw):** [Open in Excalidraw](https://excalidraw.com/#json=qIouG7l_Yk79xf23aJeBy,i2ohpo8AyAcW2Z8uQixiDQ)  
> **Local Diagram Render:** `architecture-diagram.png` (in root directory)  
> **Local Development URL:** `http://localhost:5173`

---

## 1. Executive Summary & Vision

The **AI Trading Assistant** is an institutional-grade financial intelligence, market research, and equity analysis platform.

Unlike retail stock quote trackers or speculative day-trading tools, the AI Trading Assistant synthesizes multiple heterogeneous financial streams into a unified, transparent research workflow:
1. **Macro & Index Metrics** (NIFTY 50, SENSEX, BANK NIFTY, sectoral breadth)
2. **Company Performance & Historical Trends** (Interactive timeframe charts, sparklines, price action)
3. **Curated Financial News & Media Feeds** (Source attribution, time-stamping, bias reduction)
4. **Automated Sentiment Analysis** (Bullish/Bearish/Neutral classification of headlines and filings)
5. **Structured AI-Assisted Research Reports** (Evidence vs. conflicting signals, risk factors, analytical limitations)

The platform adheres to strict financial transparency: facts are explicitly demarcated from AI interpretations, all external evidence is cited, uncertainty bounds are stated, and fabricated or simulated numbers are never passed off as live exchange data.

---

## 2. High-Level Architecture

The application is structured as a client-side Single Page Application (SPA) designed with a clean **Layered Architecture**. This ensures the user interface remains completely decoupled from specific data APIs, allowing external market providers, news sources, and AI models to be swapped in without modifying UI components.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        1. APPLICATION SHELL                            │
│   AppShell Layout │ Collapsible Sidebar │ Top Header │ Global Search   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                    2. CLIENT ROUTING (React Router 7)                   │
│   Dashboard │ Market Overview │ Stock Research │ Watchlist │ News ...  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                  3. REUSABLE PRESENTATION COMPONENTS                   │
│   MarketIndexCard │ MarketChart │ WatchlistPanel │ AIInsightsPanel ... │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│               4. SERVICE ABSTRACTION & DATA PERSISTENCE                │
│   MarketDataProvider (Interface) │ WatchlistService (LocalStorage)     │
│   DemoMarketDataProvider (Stub)  │ Strict TypeScript Type Contracts    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                     5. FUTURE INTEGRATION SLOTS                        │
│   Market Data API     News API Adapter    AI Reasoning Engine   NLP    │
│   (Yahoo/NSE/Alpha)   (Finnhub/RSS)       (Claude/OpenAI/9Router) FinBERT│
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Component Breakdown

### 3.1 Application Shell (`src/components/AppShell.tsx`)
- **Responsive Navigation Sidebar:** 7 core views with active route highlighting, desktop toggle collapse, and mobile slide-out drawer.
- **Top Header:** Context-aware dynamic page titles, simulated global ticker search bar, real-time market session status indicator (Open/Closed), and quick access to settings and profile.
- **Design Tokens (`src/index.css`):** Built with Tailwind CSS v4 using a specialized financial research theme:
  - Base: Deep charcoal & obsidian (`#0f1117`, `#161922`, `#1f2430`)
  - Positive Signals: Emerald green (`#10b981`)
  - Negative Signals: Ruby red (`#ef4444`)
  - Typography: Google Fonts Inter (300 to 700 weights)

### 3.2 Routed Pages (`src/pages/`)
1. **Dashboard (`/`):** Unified executive landing screen aggregating top indices, performance area charts, quick watchlist preview, recent news sentiment, and high-level AI observations.
2. **Market Overview (`/market`):** Comprehensive market breadth page featuring Indian benchmark indices (NIFTY 50, SENSEX, BANK NIFTY, NIFTY IT) with sparkline trends, sector performance breakdown, and advance/decline metrics.
3. **Stock Research (`/research`):** Deep-dive workspace for individual equities. Includes symbol selector, fundamentals cards, historical chart viewer, and the trigger for the 8-step research pipeline.
4. **Watchlist (`/watchlist`):** Dedicated ticker tracker backed by browser `LocalStorage`. Users can add, review, and delete equities with live price changes and sparkline previews.
5. **News & Sentiment (`/news`):** Aggregated media feed tagged by sentiment classification (`Positive`, `Negative`, `Neutral`, `Mixed`, `Not Analyzed`), accompanied by source links and publication timestamps.
6. **AI Analysis (`/analysis`):** Institutional research report view displaying structured AI observations, conflicting market data, risk disclosures, and mandatory compliance disclaimers.
7. **Settings (`/settings`):** Hardware, environment, and external integration control panel. Displays configuration status for Market Data, News, AI Engine, and Sentiment services.

### 3.3 Visualizations & Core UI (`src/components/`)
- **`MarketIndexCard.tsx`:** Renders live index levels, point change, percentage delta, and an SVG mini sparkline powered by Recharts. Clearly bears a `DEMO` badge when connected to sample data.
- **`MarketChart.tsx`:** High-resolution Recharts `AreaChart` with gradient fill, crosshairs, price tooltips, and interactive timeframe selectors (`1D`, `1W`, `1M`, `3M`, `6M`, `1Y`).
- **`Watchlist.tsx`:** Interactive data table featuring dynamic item addition, instant deletion, and local persistence.
- **`NewsSection.tsx`:** Filterable news feed displaying source badges, sentiment colors, and informative empty states when no live provider is configured.
- **`AIInsightsPanel.tsx`:** Structured research cards categorized by observation type (`market-overview`, `stock-analysis`, `trend`, `risk`, `sentiment`). Avoids generic chat window interfaces in favor of institutional research briefs.
- **`StockAnalysisWorkspace.tsx`:** Search input and visual execution tracker for the 8-step equity analysis workflow.
- **`ui.tsx`:** Reusable atomic primitives including `SectionCard`, `Badge`, `DemoBadge`, `EmptyState`, and `LoadingState`.

---

## 4. Service Abstraction & Data Flow

To prevent vendor lock-in and avoid tightly coupling UI components to external APIs, the application uses an **Interface-Based Adapter Pattern**:

### 4.1 Market Data Provider Interface (`src/services/marketDataService.ts`)
```typescript
export interface MarketDataProvider {
  getIndices(): Promise<MarketIndex[]>;
  getStockPrice(symbol: string): Promise<WatchlistItem | null>;
  getHistoricalData(symbol: string, timeframe: TimeFrame): Promise<ChartDataPoint[]>;
  searchStocks(query: string): Promise<{ symbol: string; companyName: string; exchange: string }[]>;
}
```
- **Current implementation:** `DemoMarketDataProvider` safely satisfies the contract, logs missing connection warnings to the console, and prevents spurious API calls or fabricated statistics.
- **Future implementation:** A `YahooFinanceProvider` or `NSEDataProvider` can implement this exact interface with zero modifications required in the React UI layer.

### 4.2 Watchlist Service (`src/services/watchlistService.ts`)
- Manages client-side persistence using the browser's `localStorage` key `ata-watchlist`.
- Provides synchronous CRUD operations: `getWatchlist()`, `addToWatchlist()`, `removeFromWatchlist()`, `isInWatchlist()`.
- Pre-populated with default blue-chip tickers (TCS, RELIANCE, INFY, HDFCBANK) if the store is empty.

### 4.3 Data Contracts (`src/types/index.ts`)
Defines strict TypeScript models for:
- `MarketIndex`: Index quote, change delta, trading status, sparkline array.
- `WatchlistItem`: Stock ticker, company name, latest price, delta, history points.
- `NewsItem`: Headline, source, timestamp, ticker symbol, sentiment classification.
- `AIInsight`: Research finding, category, confidence level, cited data sources.
- `StockAnalysisRequest`: Symbol, company name, exchange identifier.
- `TimeFrame`: Allowed historical intervals (`1D`, `1W`, `1M`, `3M`, `6M`, `1Y`).

---

## 5. The 8-Step Stock Research Pipeline

The application establishes a clear 8-phase research pipeline for analyzing individual equities:

```
[ Step 1: Select Company & Symbol ]
               │
               ▼
[ Step 2: Collect Live Stock Data ] (Quotes, depth, volume)
               │
               ▼
[ Step 3: Retrieve Historical Performance ] (1D to 1Y trend data)
               │
               ▼
[ Step 4: Collect Company Fundamentals ] (Financial statements, ratios)
               │
               ▼
[ Step 5: Retrieve Relevant News ] (Verified media articles & disclosures)
               │
               ▼
[ Step 6: Analyze News & Sentiment ] (NLP classification)
               │
               ▼
[ Step 7: Examine Trends & Indicators ] (Moving averages, momentum, volatility)
               │
               ▼
[ Step 8: Synthesize Structured Report ] (Evidence-backed outlook & risk factors)
```

---

## 6. Financial Research Ethics & Governance

The AI Trading Assistant is designed around institutional research principles:
1. **Fact vs. Interpretation Separation:** Verified market statistics and financial statement entries are strictly separated from AI-generated interpretations.
2. **Transparent Attribution:** Every AI insight must link back to specific source data (news headline, financial filing, or historical metric).
3. **Uncertainty & Risk Disclosure:** Outputs communicate confidence intervals, conflicting market indicators, and macro vulnerabilities.
4. **No Financial Advice:** Prominent legal disclosures establish that outputs are for educational research purposes and never guarantee future returns or price targets.
5. **Truth in Data:** Mock or demo data is explicitly labeled with a `DEMO` badge; the system never displays a `LIVE` indicator without a verified real-time stream.

---

## 7. Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Framework | **React** | 19.3.1 | Core UI component model |
| Language | **TypeScript** | 7.0.2 | Compile-time type safety across models and services |
| Build Tool | **Vite** | 8.4.0 | Instant HMR development and optimized production bundling |
| Styling | **Tailwind CSS** | 4.3.5 | `@theme`-based CSS design system, dark mode native |
| Routing | **React Router** | 7.18.7 | Client-side page navigation with deep linking |
| Visualizations | **Recharts** | 3.11.2 | High-performance SVG charts and responsive sparklines |
| Icons | **Lucide React** | 1.84.0 | Feather-style financial and interface iconography |

---

## 8. How to Run & Verify

### Development Server
```bash
cd /home/chintu/ai-trading-assistant
npm run dev
# Accessible at http://localhost:5173
```

### Production Build & Linting
```bash
npm run build   # Runs type checking (tsc -b) followed by Vite production bundle
npm run preview # Preview production build locally
```

### Environment Variables (`.env.example`)
To configure future third-party providers, copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Contains placeholder slots for:
- `VITE_MARKET_DATA_PROVIDER` (e.g. `yahoo`, `nse`, `alphavantage`)
- `VITE_NEWS_API_KEY`
- `VITE_AI_PROVIDER` (e.g. `openai`, `anthropic`, `local-9router`)
- `VITE_AI_API_KEY` or `VITE_AI_BASE_URL`
