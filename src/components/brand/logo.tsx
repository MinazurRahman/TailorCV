import { cn } from "@/lib/utils"

/**
 * The mark: a sheet of paper with one line under a highlighter stroke, the product's one bold element
 * (design.md 1), on a solid tile so it reads apart from the outline nav icons. Fixed colours, so it looks
 * the same in both themes. The same drawing is `src/app/icon.svg`; change both together.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-7 shrink-0", className)}>
      <rect width="24" height="24" rx="5.5" fill="#1d4ed8" />
      <path d="M7 4.5h7l4 4V19a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5V5a.5.5 0 0 1 .5-.5Z" fill="#fff" />
      <path d="M14 4.5v4h4Z" fill="#b9c9f5" />
      <rect x="8" y="12.6" width="8.6" height="2.8" rx=".5" fill="#ffe27a" />
      <path d="M8.75 10.25h3.5M8.75 14h6.75M8.75 17.25h4.75" fill="none" stroke="#1a2230" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  )
}

/** Mark plus wordmark, for the site and app headers. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-panel font-semibold text-ink", className)}>
      <LogoMark />
      TailorCV
    </span>
  )
}
