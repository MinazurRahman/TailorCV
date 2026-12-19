import type { Metadata } from "next"
import { CvList } from "@/components/cv/cv-list"
import { PageContainer } from "@/components/shell/page-header"

export const metadata: Metadata = { title: "My CVs" }

export default function CvsPage() {
  return (
    <PageContainer>
      <CvList />
    </PageContainer>
  )
}
