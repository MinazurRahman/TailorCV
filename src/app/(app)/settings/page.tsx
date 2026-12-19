import type { Metadata } from "next"
import { EmptyState } from "@/components/ui/empty-state"
import { PageContainer, PageHeader } from "@/components/shell/page-header"

export const metadata: Metadata = { title: "Settings" }

export default function SettingsPage() {
  return (
    <PageContainer>
      <PageHeader title="Settings" />
      <EmptyState>Settings for your saved data will appear here.</EmptyState>
    </PageContainer>
  )
}
