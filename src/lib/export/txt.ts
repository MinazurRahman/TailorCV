import type { Block } from "./document"

/** Plain text for pasting into application forms. Same blocks, same order as the other formats. */
export function buildTxt(blocks: Block[]): string {
  const lines: string[] = []
  for (const block of blocks) {
    if (block.kind === "photo") continue
    if (block.gap !== "none" && lines.length) lines.push("")
    lines.push(block.kind === "bullet" ? `- ${block.text}` : block.text)
  }
  return lines.join("\n") + "\n"
}
