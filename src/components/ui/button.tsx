import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

// Each variant sets its own border colour, so classes are correct with or without cn().
// Heights per design.md: 36px default, 32px compact, 44px on touch devices.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-control border text-body font-medium whitespace-nowrap transition-colors duration-120 select-none disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "border-transparent bg-primary text-on-primary hover:bg-primary-hover",
        secondary:
          "border-line-strong bg-surface text-ink hover:bg-surface-sunken aria-expanded:bg-surface-sunken",
        ghost:
          "border-transparent text-ink hover:bg-surface-sunken aria-expanded:bg-surface-sunken",
        danger: "border-transparent bg-danger text-on-primary hover:opacity-90",
        link: "h-auto! border-transparent px-0! text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3.5 pointer-coarse:h-11",
        lg: "h-11 px-5 text-panel",
        compact: "h-8 px-3 text-small pointer-coarse:h-11",
        icon: "size-9 pointer-coarse:size-11",
        "icon-compact": "size-8 pointer-coarse:size-11",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
