import { useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import {
  LayoutDashboard, TrendingUp, Search, Eye, Newspaper,
  Brain, Settings, ChevronLeft, ChevronRight, Bell, Menu
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { id: 'market', label: 'Market Overview', icon: TrendingUp, path: '/market' },
  { id: 'research', label: 'Stock Research', icon: Search, path: '/research' },
  { id: 'watchlist', label: 'Watchlist', icon: Eye, path: '/watchlist' },
  { id: 'news', label: 'News & Sentiment', icon: Newspaper, path: '/news' },
  { id: 'analysis', label: 'AI Analysis', icon: Brain, path: '/analysis' },
]

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/market': 'Market Overview',
  '/research': 'Stock Research',
  '/watchlist': 'Watchlist',
  '/news': 'News & Sentiment',
  '/analysis': 'AI Analysis',
  '/settings': 'Settings',
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const pageTitle = PAGE_TITLES[location.pathname] || 'AI Trading Assistant'

  return (
    <div className="flex h-screen overflow-hidden bg-surface-primary">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50
        flex flex-col bg-surface-secondary border-r border-border-primary
        transition-all duration-200 ease-in-out
        ${collapsed ? 'w-[68px]' : 'w-[240px]'}
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className={`flex items-center h-16 border-b border-border-primary px-4 ${collapsed ? 'justify-center' : 'gap-3'}`}>
          <div className="w-8 h-8 rounded-lg bg-accent-green/20 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-accent-green" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <h1 className="text-sm font-semibold text-text-primary truncate">AI Trading</h1>
              <p className="text-[10px] text-text-muted truncate">Assistant</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path
            const Icon = item.icon
            return (
              <Link
                key={item.id}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                  transition-colors duration-150
                  ${collapsed ? 'justify-center' : ''}
                  ${isActive
                    ? 'bg-accent-green/10 text-accent-green'
                    : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                  }
                `}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* Settings + Collapse */}
        <div className="border-t border-border-primary p-2 space-y-1">
          <Link
            to="/settings"
            onClick={() => setMobileOpen(false)}
            className={`
              flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
              transition-colors duration-150
              ${collapsed ? 'justify-center' : ''}
              ${location.pathname === '/settings'
                ? 'bg-accent-green/10 text-accent-green'
                : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              }
            `}
            title={collapsed ? 'Settings' : undefined}
          >
            <Settings className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span>Settings</span>}
          </Link>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm
              text-text-muted hover:bg-surface-hover hover:text-text-secondary transition-colors
              justify-center"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 border-b border-border-primary flex items-center justify-between px-4 lg:px-6 bg-surface-secondary/50 shrink-0">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-1.5 rounded-lg hover:bg-surface-hover text-text-secondary"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-semibold text-text-primary">{pageTitle}</h2>
          </div>

          <div className="flex items-center gap-3">
            {/* Global search */}
            <div className="hidden md:flex items-center gap-2 bg-surface-tertiary border border-border-primary
              rounded-lg px-3 py-2 w-[320px] lg:w-[400px] text-sm">
              <Search className="w-4 h-4 text-text-muted shrink-0" />
              <input
                type="text"
                placeholder="Search companies, stocks or symbols..."
                className="bg-transparent border-none outline-none text-text-primary placeholder:text-text-muted w-full"
                disabled
                title="Search will be available when a market data provider is connected"
              />
            </div>

            {/* Market status */}
            <div className="hidden lg:flex items-center gap-2 text-xs text-text-muted border border-border-primary rounded-lg px-3 py-2">
              <div className="w-2 h-2 rounded-full bg-text-muted" title="Market status unavailable" />
              <span>Market Status Unknown</span>
            </div>

            {/* Notifications */}
            <button
              className="p-2 rounded-lg hover:bg-surface-hover text-text-muted transition-colors relative"
              title="Notifications - coming soon"
              disabled
            >
              <Bell className="w-[18px] h-[18px]" />
            </button>

            {/* Settings shortcut */}
            <Link
              to="/settings"
              className="p-2 rounded-lg hover:bg-surface-hover text-text-muted transition-colors"
            >
              <Settings className="w-[18px] h-[18px]" />
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
