"use client"

import Link from "next/link"
import { Button, buttonVariants } from "@/components/ui/button"

/** Shown when a page fails to render. No error details or stack traces (SECURITY.md 4.9). */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1200px] flex-col justify-center gap-4 px-4 sm:px-6 lg:px-8">
      <h1 className="text-page font-semibold text-ink">This page couldn&apos;t load</h1>
      <p className="max-w-[60ch] text-body text-ink-muted">
        Something went wrong while showing this page. Your CVs are still saved in this browser. Try again, or go back to My CVs.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
        <Link href="/cvs" className={buttonVariants({ variant: "ghost" })}>
          Go to My CVs
        </Link>
      </div>
    </main>
  )
}
