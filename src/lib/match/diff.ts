// Word-level diff for the review screen. Tokens keep their trailing whitespace so the text
// reassembles exactly. Bullets are short, so a plain LCS table is fast enough.

export type DiffPart = { text: string; type: "same" | "added" | "removed" }

// Words and punctuation are separate tokens, so "team" still matches "team," in the other text.
const tokenize = (s: string) => s.match(/[\p{L}\p{N}'’-]+\s*|[^\p{L}\p{N}\s]+\s*|\s+/gu) ?? []

export function diffWords(before: string, after: string): DiffPart[] {
  const a = tokenize(before)
  const b = tokenize(after)
  const key = (t: string) => t.trim().toLowerCase()
  // lcs[i][j] = length of the longest common subsequence of a[i..] and b[j..]
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      lcs[i][j] = key(a[i]) === key(b[j]) ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])

  const parts: DiffPart[] = []
  const push = (text: string, type: DiffPart["type"]) => {
    const last = parts.at(-1)
    if (last?.type === type) last.text += text
    else parts.push({ text, type })
  }
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (key(a[i]) === key(b[j])) {
      push(b[j], "same")
      i++
      j++
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) push(a[i++], "removed")
    else push(b[j++], "added")
  }
  while (i < a.length) push(a[i++], "removed")
  while (j < b.length) push(b[j++], "added")
  return parts
}
