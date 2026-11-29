import { Newspaper } from 'lucide-react'
import type { NewsItem } from '@/types'
import { EmptyState, SectionCard, Badge } from '@/components/ui'

const SENTIMENT_VARIANT: Record<string, 'green' | 'red' | 'neutral' | 'amber' | 'blue'> = {
  positive: 'green',
  negative: 'red',
  neutral: 'neutral',
  mixed: 'amber',
  'not-analyzed': 'blue',
}

function NewsItemRow({ item }: { item: NewsItem }) {
  return (
    <div className="py-3 border-b border-border-primary last:border-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-medium text-text-primary leading-snug">{item.headline}</h4>
          <p className="text-xs text-text-muted mt-1 line-clamp-2">{item.description}</p>
          <div className="flex items-center gap-3 mt-2">
            <span className="text-[11px] text-text-muted">{item.source}</span>
            <span className="text-[11px] text-text-muted">{item.publishedAt}</span>
            {item.symbol && (
              <span className="text-[11px] font-medium text-accent-blue">{item.symbol}</span>
            )}
          </div>
        </div>
        <Badge variant={SENTIMENT_VARIANT[item.sentiment] || 'neutral'}>
          {item.sentiment.replace('-', ' ')}
        </Badge>
      </div>
    </div>
  )
}

export function NewsSection({ news = [], compact = false }: { news?: NewsItem[]; compact?: boolean }) {
  const content = news.length > 0 ? (
    <div>
      {news.map((item) => <NewsItemRow key={item.id} item={item} />)}
    </div>
  ) : (
    <EmptyState
      icon={Newspaper}
      title="No news available"
      description="Financial news will appear here when a news provider is connected. The system will analyze sentiment for each article."
    />
  )

  if (compact) {
    return (
      <SectionCard title="Financial News">
        {content}
      </SectionCard>
    )
  }

  return content
}
