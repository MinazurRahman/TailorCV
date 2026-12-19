import type { Metadata } from "next"
import { Arimo, Geist } from "next/font/google"
import { headers } from "next/headers"
import { NonceProvider } from "@/components/security/nonce"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import "./globals.css"

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] })

// Arimo is metric-compatible with Arial, so the on-screen paper matches the exported file.
// Subsets match the embedded PDF font's coverage so names in other alphabets preview correctly.
const arimo = Arimo({
  variable: "--font-arimo",
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext", "greek", "vietnamese", "hebrew"],
  weight: ["400", "700"],
})

export const metadata: Metadata = {
  title: { default: "TailorCV", template: "%s | TailorCV" },
  description:
    "Tailor your CV to a job description, review every suggested change, and export a file built to be readable by applicant tracking systems.",
}

// Reading the per-request CSP nonce makes every page render per request, which nonces require.
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined
  return (
    <html lang="en" className={`${geist.variable} ${arimo.variable}`}>
      <body>
        <NonceProvider nonce={nonce}>
          <TooltipProvider>{children}</TooltipProvider>
        </NonceProvider>
        <Toaster />
      </body>
    </html>
  )
}
