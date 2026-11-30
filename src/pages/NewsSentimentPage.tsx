import { NewsSection } from '@/components/NewsSection'
import { SectionCard, EmptyState } from '@/components/ui'
import { BarChart3 } from 'lucide-react'

export function NewsSentimentPage() {
  return (
    <div className="space-y-6 max-w-[1200px]">
      <SectionCard title="Indian Financial News Feed">
        <NewsSection />
      </SectionCard>

      <SectionCard title="Sentiment Analysis Overview">
        <EmptyState
          icon={BarChart3}
          title="Sentiment analysis unanalyzed"
          description="News articles currently display unanalyzed sentiment. Automated LLM sentiment extraction will be enabled in Task 3 to classify market sentiment across sources."
        />
      </SectionCard>
    </div>
  )
}
