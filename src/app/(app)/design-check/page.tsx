import { notFound } from "next/navigation"
import { DesignCheck } from "./design-check"

export const metadata = { title: "Design check", robots: { index: false } }

// Dev-only review page: not linked anywhere and returns 404 in production builds.
export default function DesignCheckPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <DesignCheck />
}
