type PageStateProps = {
  title: string
  description: string
}

export function LoadingState({ title, description }: PageStateProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-8 text-center">
      <p className="font-medium text-brand">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

export function EmptyState({ title, description }: PageStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
      <p className="font-medium text-brand">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

export function ErrorState({ title, description }: PageStateProps) {
  return (
    <div className="rounded-xl border border-destructive/20 bg-card p-8 text-center">
      <p className="font-medium text-destructive">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
