import type { Metadata } from "next"
import { ImportCv } from "@/components/cv/import/import-cv"
import { PageContainer, PageHeader } from "@/components/shell/page-header"

export const metadata: Metadata = { title: "Import a CV" }

export default function ImportPage() {
  return (
    <PageContainer>
      <PageHeader title="Import a CV" />
      <ImportCv />
    </PageContainer>
  )
}
