import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "@/lib/utils"

export const fieldClasses =
  "w-full min-w-0 rounded-control border border-line-strong bg-surface px-3 text-body text-ink transition-colors duration-120 placeholder:text-ink-faint disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-faint aria-invalid:border-danger"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(fieldClasses, "h-9 pointer-coarse:h-11", className)}
      {...props}
    />
  )
}

export { Input }
