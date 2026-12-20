import { ImageResponse } from "next/og"

export const alt = "TailorCV: tailor your CV to each job without rewriting it by hand"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

// The share image: plain type on the app's canvas colour, with one highlighter mark (design.md's one bold element).
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 88, background: "#f3f4f6", color: "#1a2230" }}>
        <div style={{ fontSize: 36, fontWeight: 600 }}>TailorCV</div>
        <div style={{ display: "flex", flexWrap: "wrap", fontSize: 68, fontWeight: 600, lineHeight: 1.15, marginTop: 28, maxWidth: 980 }}>
          <span>Tailor your CV to each&nbsp;</span>
          <span style={{ background: "#ffe27a", padding: "0 8px" }}>job</span>
          <span>&nbsp;without rewriting it by hand.</span>
        </div>
        <div style={{ fontSize: 30, color: "#586172", marginTop: 32 }}>Review every change. Your CV stays in your browser.</div>
      </div>
    ),
    size
  )
}
