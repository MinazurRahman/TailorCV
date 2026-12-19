"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon } from "lucide-react"

// design.md: bottom right, auto-dismiss in 5 seconds. Callers add an Undo action when reversible.
const Toaster = (props: ToasterProps) => (
  <Sonner
    theme="system"
    position="bottom-right"
    duration={5000}
    icons={{
      success: <CircleCheckIcon className="size-4 text-success" />,
      info: <InfoIcon className="size-4 text-ink-muted" />,
      warning: <TriangleAlertIcon className="size-4 text-warning" />,
      error: <OctagonXIcon className="size-4 text-danger" />,
    }}
    style={
      {
        "--normal-bg": "var(--surface)",
        "--normal-text": "var(--ink)",
        "--normal-border": "var(--line)",
        "--border-radius": "10px",
      } as React.CSSProperties
    }
    toastOptions={{
      classNames: {
        toast: "shadow-popover! font-sans! text-body!",
        actionButton: "bg-surface! text-primary! font-medium!",
      },
    }}
    {...props}
  />
)

export { Toaster }
