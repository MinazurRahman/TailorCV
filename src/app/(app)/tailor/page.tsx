import type { Metadata } from "next"
import { TailorWorkspace } from "@/components/tailor/tailor-workspace"

export const metadata: Metadata = { title: "Tailor a CV" }

export default function TailorPage() {
  return <TailorWorkspace />
}
