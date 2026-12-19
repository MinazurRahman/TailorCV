import type { BlockKind } from "./document"
import { KEEP_WITH_NEXT } from "./templates"

/**
 * Splits measured blocks into pages. A heading, entry title or date line is kept on the
 * same page as the block that follows it, the same rule the DOCX and PDF use.
 * Returns the block indexes on each page.
 */
export function paginate(blocks: { kind: BlockKind; height: number }[], pageHeight: number): number[][] {
  const pages: number[][] = [[]]
  let used = 0
  let i = 0
  while (i < blocks.length) {
    // The group is this block plus any keep-with-next blocks chained to the first block after them.
    let end = i
    while (end < blocks.length - 1 && KEEP_WITH_NEXT.has(blocks[end].kind)) end++
    const groupHeight = blocks.slice(i, end + 1).reduce((sum, b) => sum + b.height, 0)
    const page = pages[pages.length - 1]
    if (page.length > 0 && used + groupHeight > pageHeight) {
      pages.push([])
      used = 0
      continue
    }
    // Place only the first block; the loop re-checks from the next one.
    pages[pages.length - 1].push(i)
    used += blocks[i].height
    i++
  }
  return pages
}
