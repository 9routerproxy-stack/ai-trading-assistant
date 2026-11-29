import { AIInsightsPanel } from '@/components/AIInsightsPanel'
import { SectionCard, EmptyState } from '@/components/ui'
import { MessageSquare, AlertTriangle } from 'lucide-react'

export function AIAnalysisPage() {
  return (
    <div className="space-y-6 max-w-[1200px]">
      <div className="bg-surface-secondary border border-border-primary rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-accent-amber mt-0.5 shrink-0" />
        <div>
          <p className="text-xs text-text-secondary">
            AI analysis is informational only. It is not financial advice. AI-generated insights may be incorrect,
            incomplete, or outdated. Always verify information from primary sources before making decisions.
          </p>
        </div>
      </div>

      <SectionCard title="AI Research Insights">
        <AIInsightsPanel />
      </SectionCard>

      <SectionCard title="Research Conversation">
        <EmptyState
          icon={MessageSquare}
          title="Research assistant not connected"
          description="When an AI provider is configured, you can ask questions about stocks, markets, and financial news. The assistant will provide structured, evidence-based analysis."
        />
      </SectionCard>
    </div>
  )
}
