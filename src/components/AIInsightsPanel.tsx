import { Brain, Lightbulb, AlertTriangle, TrendingUp, Newspaper, Shield } from 'lucide-react'
import type { AIInsight } from '@/types'
import { EmptyState, SectionCard, Badge } from '@/components/ui'

const CATEGORY_CONFIG: Record<string, { icon: typeof Brain; label: string; variant: 'green' | 'blue' | 'amber' | 'red' | 'neutral' }> = {
  'market-overview': { icon: TrendingUp, label: 'Market', variant: 'green' },
  'stock-analysis': { icon: Lightbulb, label: 'Analysis', variant: 'blue' },
  trend: { icon: TrendingUp, label: 'Trend', variant: 'green' },
  risk: { icon: AlertTriangle, label: 'Risk', variant: 'red' },
  sentiment: { icon: Brain, label: 'Sentiment', variant: 'amber' },
  'news-summary': { icon: Newspaper, label: 'News', variant: 'neutral' },
}

function InsightItem({ insight }: { insight: AIInsight }) {
  const config = CATEGORY_CONFIG[insight.category] || CATEGORY_CONFIG['market-overview']
  const Icon = config.icon

  return (
    <div className="py-4 border-b border-border-primary last:border-0">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-surface-tertiary flex items-center justify-center shrink-0 mt-0.5">
          <Icon className="w-4 h-4 text-text-secondary" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="text-sm font-medium text-text-primary">{insight.title}</h4>
            <Badge variant={config.variant}>{config.label}</Badge>
            {insight.confidence && (
              <span className="text-[10px] text-text-muted">
                {insight.confidence} confidence
              </span>
            )}
          </div>
          <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-line">{insight.content}</p>
          {insight.sources.length > 0 && (
            <div className="flex items-center gap-1 mt-2">
              <Shield className="w-3 h-3 text-text-muted" />
              <span className="text-[10px] text-text-muted">
                Sources: {insight.sources.join(', ')}
              </span>
            </div>
          )}
          <p className="text-[10px] text-text-muted mt-1">{insight.timestamp}</p>
        </div>
      </div>
    </div>
  )
}

export function AIInsightsPanel({ insights = [], compact = false }: { insights?: AIInsight[]; compact?: boolean }) {
  const content = insights.length > 0 ? (
    <div>
      {insights.map((insight) => <InsightItem key={insight.id} insight={insight} />)}
    </div>
  ) : (
    <EmptyState
      icon={Brain}
      title="No AI insights available"
      description="AI-generated research insights will appear here when analysis providers are connected. Insights include market summaries, risk assessments, and trend analysis."
    />
  )

  if (compact) {
    return (
      <SectionCard
        title="AI Insights"
        headerRight={
          <span className="text-[10px] text-text-muted">Powered by AI analysis</span>
        }
      >
        {content}
      </SectionCard>
    )
  }

  return content
}
