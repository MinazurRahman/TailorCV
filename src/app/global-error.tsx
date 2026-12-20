"use client"

// Last-resort page when the root layout itself fails. It can't rely on the app's styles loading.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "48px 16px", color: "#1a2230", background: "#f3f4f6" }}>
        <main style={{ maxWidth: 640, margin: "0 auto" }}>
          <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>TailorCV couldn&apos;t load</h1>
          <p style={{ fontSize: 15, lineHeight: "24px" }}>Your CVs are still saved in this browser. Reload the page to try again.</p>
          <button type="button" onClick={reset} style={{ fontSize: 15, padding: "8px 14px", marginTop: 12 }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  )
}
