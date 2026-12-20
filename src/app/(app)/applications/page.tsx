import type { Metadata } from "next"
import { ApplicationsBoard } from "@/components/applications/board"
import { PageContainer } from "@/components/shell/page-header"

export const metadata: Metadata = { title: "Applications" }

export default function ApplicationsPage() {
  return (
    <PageContainer>
      <ApplicationsBoard />
    </PageContainer>
  )
}
