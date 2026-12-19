import type { Metadata } from "next"

export const metadata: Metadata = { title: "Edit CV" }

// Phase 2 builds the editor; this placeholder shows the 45/55 workspace split from design.md.
export default function CvWorkspacePage() {
  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col lg:h-dvh lg:min-h-0">
      <div className="border-b border-line bg-surface px-4 py-4 sm:px-6">
        <h1 className="text-section font-semibold text-ink">Edit CV</h1>
      </div>
      <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[45fr_55fr]">
        <section aria-label="Editor" className="border-line bg-surface p-6 lg:overflow-y-auto lg:border-r">
          <p className="max-w-[60ch] text-body text-ink-muted">Your CV sections will be edited here.</p>
        </section>
        <section aria-label="Preview" className="hidden bg-canvas p-8 lg:block lg:overflow-y-auto">
          <div className="mx-auto aspect-[210/297] w-full max-w-[640px] rounded-paper bg-paper shadow-paper" />
        </section>
      </div>
    </div>
  )
}
