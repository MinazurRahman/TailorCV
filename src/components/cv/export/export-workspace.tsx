"use client"

import Link from "next/link"
import { useState } from "react"
import { buttonVariants } from "@/components/ui/button"
import { PreviewPane } from "@/components/cv/paper/preview-pane"
import { CvGate, WorkspaceFrame } from "@/components/cv/workspace-frame"
import { ExportPanel } from "./export-panel"

export function ExportWorkspace({ id }: { id: string }) {
  const [pageCount, setPageCount] = useState<number>()
  return (
    <CvGate id={id}>
      {(cv) => (
        <WorkspaceFrame
          title={`Export ${cv.meta.name}`}
          action={
            <Link href={`/cvs/${id}`} className={buttonVariants({ size: "compact" })}>
              Back to editor
            </Link>
          }
          leftName="Options"
          left={<ExportPanel cv={cv} pageCount={pageCount} />}
          right={<PreviewPane cv={cv} onPageCount={setPageCount} />}
        />
      )}
    </CvGate>
  )
}
