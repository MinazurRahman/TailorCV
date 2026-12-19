import { Document, Font, Page, pdf, Text, View } from "@react-pdf/renderer"
import type { PaperSize } from "@/lib/schema/cv"
import type { Block } from "./document"
import { blockStyle, BULLET_INDENT_PT, KEEP_WITH_NEXT, LINE_HEIGHT, type Template } from "./templates"

let registered = false

/**
 * Arimo (Arial metrics, wide character coverage) is embedded so names like "Łukasz" or "Nguyễn"
 * render correctly and the text stays selectable. fontBase is a URL in the browser or a path in tests.
 */
export function registerPdfFonts(fontBase: string) {
  if (registered) return
  Font.register({
    family: "Arimo",
    fonts: [
      { src: `${fontBase}/Arimo-Regular.ttf`, fontWeight: 400 },
      { src: `${fontBase}/Arimo-Bold.ttf`, fontWeight: 700 },
    ],
  })
  // Hyphenation would split words across lines, which some parsers read as two words.
  Font.registerHyphenationCallback((word) => [word])
  registered = true
}

export function CvPdf({ blocks, template, paperSize, title }: { blocks: Block[]; template: Template; paperSize: PaperSize; title: string }) {
  return (
    <Document title={title} creator="TailorCV" producer="TailorCV" language="en">
      <Page
        size={paperSize === "a4" ? "A4" : "LETTER"}
        style={{ padding: template.marginPt, fontFamily: "Arimo", fontSize: 10.5, lineHeight: LINE_HEIGHT, color: "#000000" }}
      >
        {blocks.map((block, i) => {
          const style = blockStyle(block.kind, template)
          // Same box model as the paper preview: gap above, after-space below, rule 1pt under heading text.
          const box = { paddingTop: template.gapPt[block.gap], paddingBottom: style.afterPt }
          const text = { fontSize: style.sizePt, fontWeight: style.bold ? 700 : 400 }
          // minPresenceAhead keeps headings and entry titles with the line that follows them.
          const keep = KEEP_WITH_NEXT.has(block.kind) ? 30 : undefined
          if (block.kind === "heading")
            return (
              <View key={i} wrap={false} minPresenceAhead={keep} style={box}>
                <View style={template.headingRule ? { borderBottomWidth: 0.5, borderBottomColor: "#000000", paddingBottom: 1 } : {}}>
                  <Text style={text}>{block.text}</Text>
                </View>
              </View>
            )
          return block.kind === "bullet" ? (
            <View key={i} wrap={false} style={{ ...box, flexDirection: "row" }}>
              <Text style={{ ...text, width: BULLET_INDENT_PT }}>{"•"}</Text>
              <Text style={{ ...text, flex: 1 }}>{block.text}</Text>
            </View>
          ) : (
            <View key={i} wrap={false} minPresenceAhead={keep} style={box}>
              <Text style={text}>{block.text}</Text>
            </View>
          )
        })}
      </Page>
    </Document>
  )
}

export async function buildPdf(
  blocks: Block[],
  template: Template,
  paperSize: PaperSize,
  title: string,
  fontBase: string
): Promise<Blob> {
  registerPdfFonts(fontBase)
  return pdf(<CvPdf blocks={blocks} template={template} paperSize={paperSize} title={title} />).toBlob()
}
