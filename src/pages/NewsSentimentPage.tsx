import { NewsSection } from '@/components/NewsSection'
import { SectionCard, EmptyState } from '@/components/ui'
import { BarChart3 } from 'lucide-react'

export function NewsSentimentPage() {
  return (
    <div className="space-y-6 max-w-[1200px]">
      <SectionCard title="Financial News Feed">
        <NewsSection />
      </SectionCard>

      <SectionCard title="Sentiment Analysis Overview">
        <EmptyState
          icon={BarChart3}
          title="Sentiment analysis unavailable"
          description="Aggregate sentiment analysis will be available when news and sentiment providers are connected. This section will show trends in market sentiment across sources."
        />
      </SectionCard>
    </div>
  )
}
