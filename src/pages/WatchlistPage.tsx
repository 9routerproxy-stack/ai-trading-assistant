import { Watchlist } from '@/components/Watchlist'
import { SectionCard } from '@/components/ui'

export function WatchlistPage() {
  return (
    <div className="space-y-6 max-w-[1000px]">
      <SectionCard
        title="Your Watchlist"
        headerRight={
          <p className="text-[10px] text-text-muted">Stored locally in your browser</p>
        }
      >
        <Watchlist />
      </SectionCard>
    </div>
  )
}
