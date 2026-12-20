import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site"

// Public pages only. CV pages hold data that lives in each person's browser, so they aren't listed.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl()
  return ["/", "/privacy", "/help"].map((path) => ({ url: new URL(path, base).toString(), changeFrequency: "monthly" }))
}
