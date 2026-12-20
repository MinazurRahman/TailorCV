"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense, useState } from "react"
import { CircleHelp, FilePenLine, FileText, Menu, Settings, SquareKanban } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { Logo } from "@/components/brand/logo"
import { ThemeToggle } from "./theme-toggle"

const navItems = [
  { href: "/cvs", label: "My CVs", icon: FileText },
  { href: "/tailor", label: "Tailor a CV", icon: FilePenLine },
  { href: "/applications", label: "Applications", icon: SquareKanban },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/help", label: "Help", icon: CircleHelp },
] as const

type NavProps = { onNavigate?: () => void }

// The pathname is only known at request time on dynamic routes, so it streams in behind Suspense.
function NavList(props: NavProps) {
  return (
    <Suspense fallback={<NavLinks pathname="" {...props} />}>
      <CurrentNavLinks {...props} />
    </Suspense>
  )
}

function CurrentNavLinks(props: NavProps) {
  return <NavLinks pathname={usePathname()} {...props} />
}

function NavLinks({ pathname, onNavigate }: NavProps & { pathname: string }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {navItems.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`)
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-9 items-center gap-3 rounded-control px-3 text-body text-ink-muted transition-colors duration-120 hover:bg-surface-sunken hover:text-ink pointer-coarse:h-11",
                active &&
                  "bg-primary-soft font-medium text-ink before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary hover:bg-primary-soft"
              )}
            >
              <Icon aria-hidden className="size-4" strokeWidth={1.75} />
              {label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function Wordmark() {
  return (
    <Link href="/" className="rounded-tag">
      <Logo />
    </Link>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface px-3 py-5 lg:flex">
        <div className="px-3 pb-6">
          <Wordmark />
        </div>
        <nav aria-label="Main">
          <NavList />
        </nav>
        <div className="mt-auto flex flex-col gap-2">
          <ThemeToggle withLabel className="mx-1 w-fit" />
          <p className="px-3 text-small text-ink-muted">Stored in this browser only.</p>
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
        <Wordmark />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <Button
              variant="ghost"
              size="compact"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
            >
              <Menu aria-hidden />
              Menu
            </Button>
            <SheetContent side="left" className="w-[280px] px-3 py-5">
              <SheetTitle className="px-3 pb-4">TailorCV</SheetTitle>
              <nav aria-label="Main">
                <NavList onNavigate={() => setMenuOpen(false)} />
              </nav>
              <p className="mt-auto px-3 text-small text-ink-muted">Stored in this browser only.</p>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <main id="main" className="min-w-0">
        {children}
      </main>
    </div>
  )
}
