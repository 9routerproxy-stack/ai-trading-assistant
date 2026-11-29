import { Routes, Route, Navigate } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { Dashboard } from '@/pages/Dashboard'
import { MarketOverviewPage } from '@/pages/MarketOverviewPage'
import { StockResearchPage } from '@/pages/StockResearchPage'
import { WatchlistPage } from '@/pages/WatchlistPage'
import { NewsSentimentPage } from '@/pages/NewsSentimentPage'
import { AIAnalysisPage } from '@/pages/AIAnalysisPage'
import { SettingsPage } from '@/pages/SettingsPage'

function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/market" element={<MarketOverviewPage />} />
        <Route path="/research" element={<StockResearchPage />} />
        <Route path="/watchlist" element={<WatchlistPage />} />
        <Route path="/news" element={<NewsSentimentPage />} />
        <Route path="/analysis" element={<AIAnalysisPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}

export default App
