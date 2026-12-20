import type { Metadata } from "next"
import { Suspense } from "react"
import { CoverLetterWorkspace } from "@/components/cover-letter/cover-letter-workspace"
import { WorkspaceSkeleton } from "@/components/cv/workspace-frame"

export const metadata: Metadata = { title: "Cover letter" }

export default function CoverLetterPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <Workspace params={params} />
    </Suspense>
  )
}

async function Workspace({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <CoverLetterWorkspace id={id} />
}
