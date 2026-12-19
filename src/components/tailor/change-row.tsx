"use client"

import { useState } from "react"
import { CircleCheck, Pencil, TriangleAlert, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { ReviewedChange } from "@/lib/ai/schemas"
import { diffWords } from "@/lib/match/diff"
import type { Cv } from "@/lib/schema/cv"
import { cn } from "@/lib/utils"
import type { Decision } from "@/store/tailor"

/** One proposed change: where, before and after, why, and the person's decision. */
export function ChangeRow({
  change,
  decision,
  source,
  onDecide,
}: {
  change: ReviewedChange
  decision: Decision | undefined
  source: Cv
  onDecide: (decision: Decision | null) => void
}) {
  const [editing, setEditing] = useState<string | null>(null)
  const after = decision?.status === "edited" ? decision.after : change.after
  const status = decision?.status ?? "pending"
  const titleId = `${change.id}-title`

  return (
    <li aria-labelledby={titleId} className={cn("flex flex-col gap-3 px-4 py-4 sm:px-6", status === "accepted" || status === "edited" ? "animate-accept-flash" : "")} key={status}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 id={titleId} className="text-small font-medium text-ink-muted">
          {change.label}
        </h3>
        <StatusLabel status={status} />
      </div>

      {change.suspicious && (
        <div className="flex gap-2 rounded-control border border-warning/40 bg-warning-soft px-3 py-2 text-small text-ink">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          <div className="flex flex-col gap-0.5">
            <p className="font-medium">Flagged: check this before accepting</p>
            <ul className="flex flex-col gap-0.5">
              {change.flags.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <p>Add this only if it is true for you. Flagged changes are never included in Accept all.</p>
          </div>
        </div>
      )}

      {editing !== null ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (editing.trim()) onDecide({ status: "edited", after: editing.trim().replace(/\s+/g, " ") })
            setEditing(null)
          }}
        >
          <label htmlFor={`${change.id}-edit`} className="text-small font-medium text-ink">
            Your version
          </label>
          <Textarea id={`${change.id}-edit`} autoFocus value={editing} onChange={(e) => setEditing(e.target.value)} className="min-h-20" />
          <div className="flex gap-2">
            <Button type="submit" size="compact">
              Save edit
            </Button>
            <Button type="button" size="compact" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Comparison change={change} after={after} source={source} />
      )}

      {change.reason && <p className="text-small text-ink-muted">{change.reason}</p>}
      {change.kind === "text" && <p className="text-small text-ink-muted">Suggested rewrite. Check it matches your real experience.</p>}

      <div className="flex flex-wrap gap-2">
        {status === "pending" ? (
          <>
            <Button size="compact" onClick={() => onDecide({ status: "accepted" })}>
              Accept change
            </Button>
            {change.kind === "text" && (
              <Button size="compact" variant="ghost" onClick={() => setEditing(typeof after === "string" ? after : "")}>
                Edit
              </Button>
            )}
            <Button size="compact" variant="ghost" onClick={() => onDecide({ status: "rejected" })}>
              Reject
            </Button>
          </>
        ) : (
          <>
            {change.kind === "text" && status !== "rejected" && editing === null && (
              <Button size="compact" variant="ghost" onClick={() => setEditing(typeof after === "string" ? after : "")}>
                Edit
              </Button>
            )}
            <Button size="compact" variant="ghost" onClick={() => onDecide(null)}>
              Undo
            </Button>
          </>
        )}
      </div>
    </li>
  )
}

function StatusLabel({ status }: { status: "pending" | Decision["status"] }) {
  const map = {
    pending: { icon: null, text: "To review", cls: "text-ink-muted" },
    accepted: { icon: CircleCheck, text: "Accepted", cls: "text-success" },
    edited: { icon: Pencil, text: "Accepted with your edit", cls: "text-success" },
    rejected: { icon: X, text: "Rejected", cls: "text-ink-muted" },
  }[status]
  const Icon = map.icon
  return (
    <span className={cn("inline-flex items-center gap-1 text-small font-medium", map.cls)}>
      {Icon && <Icon aria-hidden className="size-3.5" />}
      {map.text}
    </span>
  )
}

function Comparison({ change, after, source }: { change: ReviewedChange; after: string | string[]; source: Cv }) {
  if (change.kind === "text" && typeof change.before === "string" && typeof after === "string") {
    const parts = diffWords(change.before, after)
    return (
      <Columns
        before={parts.filter((p) => p.type !== "added").map((p, i) => (p.type === "removed" ? <Removed key={i}>{p.text}</Removed> : <span key={i}>{p.text}</span>))}
        after={parts.filter((p) => p.type !== "removed").map((p, i) => (p.type === "added" ? <Added key={i}>{p.text}</Added> : <span key={i}>{p.text}</span>))}
      />
    )
  }
  if (change.kind === "order" && Array.isArray(change.before) && Array.isArray(after)) {
    const entryId = change.path.split(".")[1]
    const bullets = source.experience.find((e) => e.id === entryId)?.bullets ?? []
    const text = (id: string) => bullets.find((b) => b.id === id)?.text ?? ""
    const list = (ids: string[]) => (
      <ol className="flex list-decimal flex-col gap-1 pl-5">
        {ids.map((id) => (
          <li key={id}>{text(id)}</li>
        ))}
      </ol>
    )
    return <Columns before={list(change.before)} after={list(after)} />
  }
  const before = Array.isArray(change.before) ? change.before : []
  const next = Array.isArray(after) ? after : []
  const lower = (list: string[]) => list.map((s) => s.toLowerCase())
  return (
    <Columns
      before={before.map((s, i) => (
        <span key={s}>
          {lower(next).includes(s.toLowerCase()) ? s : <Removed>{s}</Removed>}
          {i < before.length - 1 ? ", " : ""}
        </span>
      ))}
      after={next.map((s, i) => (
        <span key={s}>
          {lower(before).includes(s.toLowerCase()) ? s : <Added>{s}</Added>}
          {i < next.length - 1 ? ", " : ""}
        </span>
      ))}
    />
  )
}

function Columns({ before, after }: { before: React.ReactNode; after: React.ReactNode }) {
  return (
    <div className="grid gap-3 text-body text-ink sm:grid-cols-2">
      <div className="flex flex-col gap-1">
        <span className="text-small font-medium text-ink-muted">Before</span>
        <div>{before}</div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-small font-medium text-ink-muted">After</span>
        <div>{after}</div>
      </div>
    </div>
  )
}

// design.md 9: the diff never relies on colour. Removed text is struck through, added text underlined,
// and both are announced.
const Removed = ({ children }: { children: React.ReactNode }) => (
  <del className="rounded-[2px] bg-danger-soft text-ink decoration-danger">
    <span className="sr-only">removed: </span>
    {children}
  </del>
)
const Added = ({ children }: { children: React.ReactNode }) => (
  <ins className="rounded-[2px] bg-success-soft text-ink underline decoration-success underline-offset-2">
    <span className="sr-only">added: </span>
    {children}
  </ins>
)
