import { useState, useEffect } from 'react'
import { Newspaper, ExternalLink, RefreshCw, Search, AlertCircle } from 'lucide-react'
import type { NewsItem } from '@/types'
import { EmptyState, SectionCard, Badge } from '@/components/ui'
import { newsService } from '@/services/newsService'

const SENTIMENT_VARIANT: Record<string, 'green' | 'red' | 'neutral' | 'amber' | 'blue'> = {
  positive: 'green',
  negative: 'red',
  neutral: 'neutral',
  mixed: 'amber',
  'not-analyzed': 'blue',
}

function NewsItemRow({ item }: { item: NewsItem }) {
  return (
    <div className="py-3.5 border-b border-border-primary last:border-0 hover:bg-surface-tertiary/20 px-2 rounded-lg transition-colors group">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-medium text-accent-blue px-1.5 py-0.5 rounded bg-accent-blue/10">
              {item.source}
            </span>
            <span className="text-[11px] text-text-muted">{item.publishedAt}</span>
            {item.relatedCompany && (
              <span className="text-[11px] text-text-muted truncate max-w-[140px]" title={item.relatedCompany}>
                • {item.relatedCompany}
              </span>
            )}
            {item.symbol && (
              <span className="text-[11px] font-medium text-text-secondary bg-surface-tertiary px-1.5 py-0.2 rounded">
                {item.symbol}
              </span>
            )}
          </div>

          <a
            href={item.url || '#'}
            target={item.url ? '_blank' : undefined}
            rel="noopener noreferrer"
            className="text-sm font-medium text-text-primary group-hover:text-accent-green leading-snug flex items-baseline gap-1.5 transition-colors"
          >
            <span>{item.headline}</span>
            {item.url && (
              <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            )}
          </a>

          <p className="text-xs text-text-muted mt-1.5 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="shrink-0 flex flex-col items-end gap-2">
          <Badge variant={SENTIMENT_VARIANT[item.sentiment] || 'neutral'}>
            {item.sentiment.replace('-', ' ')}
          </Badge>
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt=""
              className="w-12 h-12 object-cover rounded-md border border-border-primary hidden sm:block"
              onError={(e) => { (e.target as HTMLElement).style.display = 'none' }}
            />
          )}
        </div>
      </div>
    </div>
  )
}

export function NewsSection({
  news: initialNews,
  compact = false,
  filterTopic,
}: {
  news?: NewsItem[]
  compact?: boolean
  filterTopic?: string
}) {
  const [news, setNews] = useState<NewsItem[]>(initialNews || [])
  const [loading, setLoading] = useState<boolean>(!initialNews || initialNews.length === 0)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [activeSearch, setActiveSearch] = useState<string>(filterTopic || '')
  const [error, setError] = useState<string | null>(null)

  const fetchNews = async (query = activeSearch, refresh = false) => {
    setLoading(true)
    setError(null)
    try {
      const items = query.trim()
        ? await newsService.searchNews(query.trim(), compact ? 8 : 20, refresh)
        : await newsService.getLatestNews(compact ? 8 : 20, refresh)
      setNews(items)
      if (items.length === 0) {
        setError(query ? `No financial news found matching "${query}"` : 'No news articles available.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retrieve financial news')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (initialNews && initialNews.length > 0) {
      setNews(initialNews)
      setLoading(false)
      return
    }

    fetchNews(filterTopic || '')
  }, [initialNews, filterTopic])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setActiveSearch(searchQuery)
    fetchNews(searchQuery)
  }

  const handleClearSearch = () => {
    setSearchQuery('')
    setActiveSearch('')
    fetchNews('')
  }

  const content = (
    <div className="space-y-3">
      {/* Search and control bar (full view or compact header) */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-primary">
          <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[200px] flex items-center gap-2 bg-surface-tertiary border border-border-primary rounded-lg px-3 py-1.5 text-xs">
            <Search className="w-3.5 h-3.5 text-text-muted shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search news by company or market keyword (e.g. Reliance, Sensex)..."
              className="bg-transparent border-none outline-none text-text-primary placeholder:text-text-muted w-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="text-[10px] text-text-muted hover:text-text-primary px-1"
              >
                Clear
              </button>
            )}
          </form>

          <button
            onClick={() => fetchNews(activeSearch, true)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-primary text-xs text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-accent-green' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      )}

      {loading && news.length === 0 ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-7 h-7 text-accent-green animate-spin" />
          <p className="text-xs text-text-muted">Loading live financial news...</p>
        </div>
      ) : error && news.length === 0 ? (
        <div className="py-10 flex flex-col items-center justify-center gap-2">
          <AlertCircle className="w-7 h-7 text-accent-amber" />
          <p className="text-xs text-text-muted">{error}</p>
          <button
            onClick={() => fetchNews(activeSearch, true)}
            className="text-xs text-accent-green hover:underline mt-1"
          >
            Try reloading
          </button>
        </div>
      ) : news.length > 0 ? (
        <div className="divide-y divide-border-primary/50">
          {news.map((item) => (
            <NewsItemRow key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Newspaper}
          title="No news available"
          description="Financial news will appear here. The system fetches live articles from verified Indian financial publications."
        />
      )}
    </div>
  )

  if (compact) {
    return (
      <SectionCard
        title="Financial News"
        headerRight={
          <button
            onClick={() => fetchNews(activeSearch, true)}
            disabled={loading}
            className="p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors disabled:opacity-40"
            title="Refresh news"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-accent-green' : ''}`} />
          </button>
        }
      >
        {content}
      </SectionCard>
    )
  }

  return content
}
