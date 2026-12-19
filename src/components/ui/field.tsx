import * as React from "react"
import { CircleAlert } from "lucide-react"
import { Label } from "@/components/ui/label"

type ControlProps = { id?: string; "aria-describedby"?: string; "aria-invalid"?: boolean }

// Label above, helper below; an error replaces the helper and carries an icon (design.md section 5).
export function Field({
  id,
  label,
  helper,
  error,
  children,
}: {
  id: string
  label: string
  helper?: string
  error?: string
  children: React.ReactElement<ControlProps>
}) {
  const hintId = `${id}-hint`
  const hint = error ?? helper
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {React.cloneElement(children, {
        id,
        "aria-describedby": hint ? hintId : undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {error ? (
        <p id={hintId} className="flex items-start gap-1.5 text-small text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      ) : (
        helper && (
          <p id={hintId} className="text-small text-ink-muted">
            {helper}
          </p>
        )
      )}
    </div>
  )
}
