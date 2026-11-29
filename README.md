# AI Trading Assistant — Financial Research & Market Analysis Platform

A modern, institutional-grade financial intelligence dashboard built with React 19, TypeScript, Vite, Tailwind CSS v4, and Recharts.

- **Live Excalidraw Architecture Board:** [View Architecture Diagram](https://excalidraw.com/#json=qIouG7l_Yk79xf23aJeBy,i2ohpo8AyAcW2Z8uQixiDQ)
- **Comprehensive Documentation:** See [`ARCHITECTURE_AND_SYSTEM_OVERVIEW.md`](./ARCHITECTURE_AND_SYSTEM_OVERVIEW.md)
- **Local Architecture Diagram:** [`architecture-diagram.png`](./architecture-diagram.png)

---

## Quick Start

```bash
# 1. Navigate to project directory
cd /home/chintu/ai-trading-assistant

# 2. Start the local development server (currently running on port 5173)
npm run dev

# 3. Build for production (TypeScript check + Vite bundle)
npm run build
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Core Features

- **AppShell & Persistent Navigation:** Collapsible sidebar, mobile navigation drawer, and top header with simulated global search.
- **7 Client-Side Routes:**
  - `/` — Unified Dashboard (indices, chart, watchlist preview, news, AI insights)
  - `/market` — Market Overview (NIFTY 50, SENSEX, BANK NIFTY, sectors)
  - `/research` — Stock Research workspace & fundamentals
  - `/watchlist` — LocalStorage-backed custom ticker tracking
  - `/news` — Financial news feed with sentiment classification tags
  - `/analysis` — Structured AI research summaries with risk & conflict disclosures
  - `/settings` — Modular provider configuration slots
- **Design System:** Deep charcoal theme (`#0f1117`), Emerald positive accents, Red negative accents.
- **Zero Fabricated Data:** Clear DEMO badges for mock data; clean empty states awaiting provider connections.
- **Provider-Ready Architecture:** Clean separation between presentation components and replaceable service adapters (`MarketDataProvider`).
