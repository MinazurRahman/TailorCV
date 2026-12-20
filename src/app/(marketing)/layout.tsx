import Link from "next/link"
import { Mail } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { ThemeToggle } from "@/components/shell/theme-toggle"
import { buttonVariants } from "@/components/ui/button"

const AUTHOR = {
  name: "Minazur Rahman Minhaz",
  email: "minhazur077@gmail.com",
  linkedin: "https://www.linkedin.com/in/minazur-rahman-290131239/",
}

/** lucide dropped brand icons; this is its former LinkedIn glyph (ISC licence), in the same outline style. */
function LinkedInIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  )
}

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
              <li>
                <ThemeToggle />
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex max-w-[40ch] flex-col gap-2">
              <Logo />
              <p className="text-small text-ink-muted">Tailor your CV to each job. Your CVs stay in your browser, with no accounts and no tracking.</p>
            </div>
            <div className="flex flex-col gap-3 sm:items-end">
              <p className="text-small text-ink-muted">
                Made by <span className="font-medium text-ink">{AUTHOR.name}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <a href={`mailto:${AUTHOR.email}`} className={buttonVariants({ size: "compact" })}>
                  <Mail aria-hidden />
                  {AUTHOR.email}
                </a>
                <a href={AUTHOR.linkedin} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "compact" })}>
                  <LinkedInIcon />
                  LinkedIn
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-line pt-6 text-small text-ink-muted sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} {AUTHOR.name}
            </p>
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
        </div>
      </footer>
    </div>
  )
}
