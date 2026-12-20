import type { Metadata } from "next"
import { Arimo, Geist } from "next/font/google"
import { headers } from "next/headers"
import { ClientConfigProvider } from "@/components/security/client-config"
import { providerInfo } from "@/lib/ai/providers-info"
import { siteUrl } from "@/lib/site"
import { THEME_SCRIPT } from "@/lib/theme"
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

const description =
  "Tailor your CV to a job description, review every suggested change, and export a file built to be readable by applicant tracking systems."

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: "TailorCV", template: "%s | TailorCV" },
  description,
  openGraph: { type: "website", siteName: "TailorCV", title: "TailorCV", description, locale: "en_GB" },
  twitter: { card: "summary_large_image" },
}

// Reading the per-request CSP nonce makes every page render per request, which nonces require.
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined
  return (
    // suppressHydrationWarning: the theme script sets data-theme on <html> before React hydrates.
    <html lang="en" className={`${geist.variable} ${arimo.variable}`} suppressHydrationWarning>
      <head>
        {/* A constant script with this request's nonce (no user data), so the theme applies before the first paint. */}
        {/* eslint-disable-next-line react/no-danger */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ClientConfigProvider nonce={nonce} aiProvider={providerInfo(process.env.AI_PROVIDER).id}>
          <TooltipProvider>{children}</TooltipProvider>
        </ClientConfigProvider>
        <Toaster />
      </body>
    </html>
  )
}
