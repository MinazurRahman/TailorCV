import type { Metadata } from "next"
import { PageContainer, PageHeader } from "@/components/shell/page-header"
import { DataSettings } from "@/components/settings/data-settings"

export const metadata: Metadata = { title: "Settings" }

export default function SettingsPage() {
  return (
    <PageContainer>
      <PageHeader title="Settings" />
      <DataSettings />
    </PageContainer>
  )
}
