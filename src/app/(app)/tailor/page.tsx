import type { Metadata } from "next"
import { EmptyState } from "@/components/ui/empty-state"
import { PageContainer, PageHeader } from "@/components/shell/page-header"

export const metadata: Metadata = { title: "Tailor a CV" }

export default function TailorPage() {
  return (
    <PageContainer>
      <PageHeader title="Tailor a CV" />
      <EmptyState>Paste a job description here to tailor one of your CVs to it.</EmptyState>
    </PageContainer>
  )
}
