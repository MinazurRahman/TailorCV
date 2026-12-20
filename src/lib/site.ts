/** The public site URL for metadata, sitemaps and Open Graph. Vercel sets the production host itself. */
export function siteUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return new URL(explicit)
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return new URL(vercel ? `https://${vercel}` : "http://localhost:3000")
}
