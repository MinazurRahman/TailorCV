import type { Metadata } from "next"
import { EmptyState } from "@/components/ui/empty-state"
import { PageContainer, PageHeader } from "@/components/shell/page-header"

export const metadata: Metadata = { title: "Help" }

export default function HelpPage() {
  return (
    <PageContainer>
      <PageHeader title="Help" />
      <EmptyState>Answers about tailoring, the review step and ATS-friendly files will appear here.</EmptyState>
    </PageContainer>
  )
}
