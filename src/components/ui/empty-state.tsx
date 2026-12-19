// design.md: one sentence explaining the area, one button for the obvious next step. No illustration.
export function EmptyState({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-panel border border-line bg-surface px-6 py-12 text-center">
      <p className="max-w-[60ch] text-body text-ink-muted">{children}</p>
      {action}
    </div>
  )
}
