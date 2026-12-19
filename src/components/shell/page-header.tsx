// Top bar inside the content area: h1 on the left, at most one primary action on the right.
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 pb-6">
      <div className="min-w-0">
        <h1 className="text-page font-semibold text-ink">{title}</h1>
        {description && <p className="mt-1 max-w-[70ch] text-body text-ink-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageContainer({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
}
