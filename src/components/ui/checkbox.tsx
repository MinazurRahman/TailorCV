"use client"

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { cn } from "@/lib/utils"
import { CheckIcon } from "lucide-react"

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        // after: pseudo-element enlarges the hit area without changing the 16px box.
        "peer relative flex size-4 shrink-0 items-center justify-center rounded-tag border border-line-strong bg-surface transition-colors duration-120 after:absolute after:-inset-3 data-checked:border-primary data-checked:bg-primary data-checked:text-on-primary data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-invalid:border-danger",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current [&>svg]:size-3.5"
      >
        <CheckIcon strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
