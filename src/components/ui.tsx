import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: { label: string; onClick: () => void }
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-12 h-12 rounded-xl bg-surface-tertiary flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-text-muted" />
      </div>
      <h3 className="text-sm font-medium text-text-primary mb-1">{title}</h3>
      <p className="text-xs text-text-muted max-w-[280px]">{description}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-4 px-4 py-2 text-xs font-medium bg-accent-green/10 text-accent-green
            rounded-lg hover:bg-accent-green/20 transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  )
}

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="w-8 h-8 border-2 border-border-primary border-t-accent-green rounded-full animate-spin mb-3" />
      <p className="text-xs text-text-muted">{message}</p>
    </div>
  )
}

export function SectionCard({ title, children, headerRight, className = '' }: {
  title: string
  children: React.ReactNode
  headerRight?: React.ReactNode
  className?: string
}) {
  return (
    <div className={`bg-surface-secondary border border-border-primary rounded-xl ${className}`}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-border-primary">
        <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
        {headerRight}
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

export function Badge({ variant, children }: {
  variant: 'green' | 'red' | 'blue' | 'amber' | 'neutral'
  children: React.ReactNode
}) {
  const styles = {
    green: 'bg-accent-green-dim text-accent-green',
    red: 'bg-accent-red-dim text-accent-red',
    blue: 'bg-accent-blue-dim text-accent-blue',
    amber: 'bg-accent-amber-dim text-accent-amber',
    neutral: 'bg-surface-tertiary text-text-secondary',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${styles[variant]}`}>
      {children}
    </span>
  )
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-accent-amber-dim text-accent-amber">
      DEMO
    </span>
  )
}
