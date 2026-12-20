"use client"

import { useSyncExternalStore } from "react"
import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { currentTheme, setTheme, subscribeTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"

/** One button: shows the theme it switches to. The server renders the light state; the client corrects it. */
export function ThemeToggle({ className, withLabel }: { className?: string; withLabel?: boolean }) {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => "light" as const)
  const next = theme === "dark" ? "light" : "dark"
  const label = `Switch to ${next} mode`
  const Icon = theme === "dark" ? Sun : Moon
  return (
    <Button
      variant="ghost"
      size={withLabel ? "compact" : "icon-compact"}
      aria-label={withLabel ? undefined : label}
      title={label}
      onClick={() => setTheme(next)}
      className={cn(withLabel && "justify-start", className)}
    >
      <Icon aria-hidden />
      {withLabel && (theme === "dark" ? "Light mode" : "Dark mode")}
    </Button>
  )
}
