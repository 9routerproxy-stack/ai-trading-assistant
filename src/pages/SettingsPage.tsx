import { SectionCard, Badge } from '@/components/ui'
import { Key, Database, Brain, Newspaper, Shield } from 'lucide-react'

const PROVIDERS = [
  {
    id: 'market-data',
    name: 'Market Data Provider',
    description: 'Stock prices, historical data, indices, company information',
    icon: Database,
    status: 'Not configured',
    configured: false,
  },
  {
    id: 'news',
    name: 'Financial News Provider',
    description: 'News articles, headlines, company-specific news',
    icon: Newspaper,
    status: 'Not configured',
    configured: false,
  },
  {
    id: 'ai',
    name: 'AI Analysis Provider',
    description: 'AI-powered research insights, trend analysis, summaries',
    icon: Brain,
    status: 'Not configured',
    configured: false,
  },
  {
    id: 'sentiment',
    name: 'Sentiment Analysis',
    description: 'News sentiment classification and aggregation',
    icon: Shield,
    status: 'Not configured',
    configured: false,
  },
]

export function SettingsPage() {
  return (
    <div className="space-y-6 max-w-[800px]">
      <SectionCard title="Data Providers">
        <div className="space-y-3">
          {PROVIDERS.map((provider) => {
            const Icon = provider.icon
            return (
              <div
                key={provider.id}
                className="flex items-center justify-between p-4 bg-surface-tertiary/50 rounded-lg border border-border-primary"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-hover flex items-center justify-center">
                    <Icon className="w-4 h-4 text-text-secondary" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-text-primary">{provider.name}</h4>
                    <p className="text-xs text-text-muted">{provider.description}</p>
                  </div>
                </div>
                <Badge variant="neutral">{provider.status}</Badge>
              </div>
            )
          })}
        </div>
        <p className="text-xs text-text-muted mt-4">
          Provider configuration will be available in a future update. API keys will be stored securely
          and never exposed in frontend code.
        </p>
      </SectionCard>

      <SectionCard title="API Keys">
        <div className="flex items-start gap-3 p-4 bg-surface-tertiary/50 rounded-lg border border-border-primary">
          <Key className="w-4 h-4 text-accent-amber mt-0.5 shrink-0" />
          <div>
            <h4 className="text-sm font-medium text-text-primary">No API keys configured</h4>
            <p className="text-xs text-text-muted mt-1">
              When data providers are added, API keys will be managed through environment variables.
              Keys are never stored in source code or exposed to the browser.
            </p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Application">
        <div className="space-y-3 text-sm">
          <div className="flex justify-between py-2">
            <span className="text-text-secondary">Version</span>
            <span className="text-text-primary font-mono text-xs">0.1.0</span>
          </div>
          <div className="flex justify-between py-2 border-t border-border-primary">
            <span className="text-text-secondary">Theme</span>
            <span className="text-text-primary text-xs">Dark</span>
          </div>
          <div className="flex justify-between py-2 border-t border-border-primary">
            <span className="text-text-secondary">Data Storage</span>
            <span className="text-text-primary text-xs">Local (Browser)</span>
          </div>
        </div>
      </SectionCard>
    </div>
  )
}
