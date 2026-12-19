import type { Metadata } from "next"
import { EmptyState } from "@/components/ui/empty-state"
import { PageContainer, PageHeader } from "@/components/shell/page-header"

export const metadata: Metadata = { title: "My CVs" }

// Phase 2 replaces this with the CV table and the "New CV" action.
export default function CvsPage() {
  return (
    <PageContainer>
      <PageHeader title="My CVs" />
      <EmptyState>Your CVs are stored in this browser and will be listed here.</EmptyState>
    </PageContainer>
  )
}
