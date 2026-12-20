import Link from "next/link"
import { Logo } from "@/components/brand/logo"

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <a href="#main" className="sr-only z-50 rounded-control bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="rounded-tag">
            <Logo />
          </Link>
          <nav aria-label="Site">
            <ul className="flex items-center gap-1 text-body">
              <li className="max-sm:hidden">
                <Link href="/#how-it-works" className="rounded-control px-2.5 py-2 text-ink-muted hover:text-ink">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="rounded-control px-2.5 py-2 text-ink-muted hover:text-ink">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/cvs" className="rounded-control px-2.5 py-2 font-medium text-ink hover:underline">
                  Open the app
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-4 py-8 text-small text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>TailorCV keeps your CVs in your browser. No accounts, no tracking.</p>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-4">
              <li>
                <Link href="/privacy" className="hover:text-ink hover:underline">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/help" className="hover:text-ink hover:underline">
                  Help
                </Link>
              </li>
              <li>
                <Link href="/cvs" className="hover:text-ink hover:underline">
                  My CVs
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  )
}
