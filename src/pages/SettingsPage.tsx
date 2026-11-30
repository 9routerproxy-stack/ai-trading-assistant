import { useState, useEffect } from 'react'
import { SectionCard, Badge } from '@/components/ui'
import { Key, Database, Brain, Newspaper, Shield, CheckCircle2 } from 'lucide-react'
import { aiService } from '@/services/aiService'

const BASE_PROVIDERS = [
  {
    id: 'market-data',
    name: 'Market Data Provider',
    description: 'NSE / BSE indices, stock quotes, and historical price candles',
    icon: Database,
    provider: 'Yahoo Finance (Indian Equities)',
    status: 'Connected',
    configured: true,
  },
  {
    id: 'news',
    name: 'Financial News Provider',
    description: 'Live business & financial articles from verified Indian media',
    icon: Newspaper,
    provider: 'Google News RSS (Financial Markets)',
    status: 'Connected',
    configured: true,
  },
  {
    id: 'ai',
    name: 'AI Analysis Provider',
    description: 'AI-powered research insights, trend analysis, summaries',
    icon: Brain,
    provider: 'Claude AI Intelligence Engine',
    status: 'Not configured',
    configured: false,
  },
  {
    id: 'sentiment',
    name: 'Sentiment Analysis',
    description: 'News sentiment classification and aggregation',
    icon: Shield,
    provider: 'Claude Sentiment Analysis',
    status: 'Not configured',
    configured: false,
  },
]

export function SettingsPage() {
  const [aiConfigured, setAiConfigured] = useState(false)
  const [aiModel, setAiModel] = useState('')

  useEffect(() => {
    aiService.getStatus().then((res) => {
      if (res) {
        setAiConfigured(res.configured)
        setAiModel(res.model)
      }
    })
  }, [])

  const providers = BASE_PROVIDERS.map((p) => {
    if (p.id === 'ai') {
      return {
        ...p,
        provider: aiConfigured ? `Claude / Gateway (${aiModel})` : 'Not configured',
        status: aiConfigured ? 'Connected' : 'Not configured',
        configured: aiConfigured,
      }
    }
    if (p.id === 'sentiment') {
      return {
        ...p,
        provider: aiConfigured ? 'Claude Intelligence Engine' : 'Pending',
        status: aiConfigured ? 'Connected' : 'Not configured',
        configured: aiConfigured,
      }
    }
    return p
  })

  return (
    <div className="space-y-6 max-w-[800px]">
      <SectionCard title="Data Providers">
        <div className="space-y-3">
          {providers.map((provider) => {
            const Icon = provider.icon
            return (
              <div
                key={provider.id}
                className="flex items-center justify-between p-4 bg-surface-tertiary/50 rounded-lg border border-border-primary"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    provider.configured ? 'bg-accent-green-dim' : 'bg-surface-hover'
                  }`}>
                    <Icon className={`w-4 h-4 ${provider.configured ? 'text-accent-green' : 'text-text-secondary'}`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-medium text-text-primary">{provider.name}</h4>
                      {provider.configured && (
                        <span className="text-[10px] text-text-muted">({provider.provider})</span>
                      )}
                    </div>
                    <p className="text-xs text-text-muted">{provider.description}</p>
                  </div>
                </div>
                <Badge variant={provider.configured ? 'green' : 'neutral'}>
                  {provider.status}
                </Badge>
              </div>
            )
          })}
        </div>
        <p className="text-xs text-text-muted mt-4">
          Market data and financial news are connected via proxy server on port 3001. API keys are safely managed through server environment variables in .env.
        </p>
      </SectionCard>

      <SectionCard title="API Configuration & Security">
        <div className="flex items-start gap-3 p-4 bg-surface-tertiary/50 rounded-lg border border-border-primary">
          {providers[0].configured ? (
            <CheckCircle2 className="w-4 h-4 text-accent-green mt-0.5 shrink-0" />
          ) : (
            <Key className="w-4 h-4 text-accent-amber mt-0.5 shrink-0" />
          )}
          <div>
            <h4 className="text-sm font-medium text-text-primary">Backend Proxy & In-Memory Cache Active</h4>
            <p className="text-xs text-text-muted mt-1 leading-relaxed">
              External data is proxied through an Express API with in-memory caching (60s quote TTL, 300s history & news TTL) to respect rate limits and keep network calls efficient.
            </p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Application">
        <div className="space-y-3 text-sm">
          <div className="flex justify-between py-2">
            <span className="text-text-secondary">Version</span>
            <span className="text-text-primary font-mono text-xs">0.2.0 (Data-Connected)</span>
          </div>
          <div className="flex justify-between py-2 border-t border-border-primary">
            <span className="text-text-secondary">Market Coverage</span>
            <span className="text-text-primary text-xs">NSE / BSE (India)</span>
          </div>
          <div className="flex justify-between py-2 border-t border-border-primary">
            <span className="text-text-secondary">Theme</span>
            <span className="text-text-primary text-xs">Dark</span>
          </div>
          <div className="flex justify-between py-2 border-t border-border-primary">
            <span className="text-text-secondary">Data Storage</span>
            <span className="text-text-primary text-xs">Local (Browser Watchlist) + Server Cache</span>
          </div>
        </div>
      </SectionCard>
    </div>
  )
}
