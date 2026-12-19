#!/usr/bin/env node
// Regenerates the CV files in e2e/fixtures used by the parsing unit tests and the upload e2e tests.
//   node scripts/make-fixtures.mjs
import { mkdirSync, writeFileSync } from "node:fs"
import { createElement as h } from "react"
import { Document, Page, renderToBuffer, Svg, Rect, Text, View } from "@react-pdf/renderer"
import { Document as Docx, Packer, Paragraph, TextRun, HeadingLevel } from "docx"

const out = new URL("../e2e/fixtures/", import.meta.url)
mkdirSync(out, { recursive: true })

const jobs = [
  {
    title: "Product designer, Acme Ltd",
    dates: "Mar 2021 – Present",
    bullets: ["Led the onboarding redesign with engineering", "Ran weekly user research sessions with customers"],
  },
  {
    title: "Junior designer, Beta Co",
    dates: "Jan 2018 – Feb 2021",
    bullets: ["Designed marketing pages and email templates", "Supported usability testing for the mobile app"],
  },
]
const text = (s, style = {}) => h(Text, { style: { fontSize: 10, ...style } }, s)
const heading = (s) => text(s, { fontSize: 12, marginTop: 10, marginBottom: 4, fontWeight: "bold" })

// Single column, with dates right-aligned on the same line as the job title.
const single = h(
  Document,
  null,
  h(
    Page,
    { size: "A4", style: { padding: 48 } },
    text("Jane Doe", { fontSize: 18 }),
    text("jane@example.com | +44 7700 900123 | Leeds, UK"),
    heading("Summary"),
    text("Product designer with eight years of experience in B2B software."),
    heading("Experience"),
    ...jobs.flatMap((j) => [
      h(View, { style: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 } }, text(j.title), text(j.dates)),
      ...j.bullets.map((b) => text(`• ${b}`)),
    ]),
    heading("Education"),
    text("BA Graphic design, University of Leeds"),
    text("2014 – 2017"),
    heading("Skills"),
    text("Figma, Prototyping, User research")
  )
)

// Two columns: a narrow sidebar (contact, skills) beside the main column (experience).
const twoColumn = h(
  Document,
  null,
  h(
    Page,
    { size: "A4", style: { padding: 40, flexDirection: "row" } },
    h(
      View,
      { style: { width: "30%", paddingRight: 16 } },
      text("Jane Doe", { fontSize: 16 }),
      text("jane@example.com"),
      text("+44 7700 900123"),
      text("Leeds, UK"),
      heading("Skills"),
      text("Figma"),
      text("Prototyping"),
      text("User research"),
      text("Design systems")
    ),
    h(
      View,
      { style: { width: "70%" } },
      heading("Summary"),
      text("Product designer with eight years of experience in B2B software."),
      heading("Experience"),
      ...jobs.flatMap((j) => [text(j.title, { marginTop: 6 }), text(j.dates), ...j.bullets.map((b) => text(`• ${b}`))]),
      heading("Education"),
      text("BA Graphic design, University of Leeds, 2014 – 2017")
    )
  )
)

// A "scanned" CV: shapes only, no text layer.
const scanned = h(
  Document,
  null,
  h(Page, { size: "A4" }, h(Svg, { width: 400, height: 300 }, h(Rect, { x: 40, y: 40, width: 300, height: 20, fill: "#333" })))
)

const docx = (withDates) =>
  Packer.toBuffer(
    new Docx({
      sections: [
        {
          children: [
            new Paragraph({ children: [new TextRun({ text: "Jane Doe", bold: true, size: 32 })] }),
            new Paragraph("jane@example.com | +44 7700 900123 | Leeds, UK"),
            new Paragraph({ text: "Experience", heading: HeadingLevel.HEADING_1 }),
            ...jobs.flatMap((j) => [
              new Paragraph({ children: [new TextRun({ text: j.title, bold: true })] }),
              ...(withDates ? [new Paragraph(j.dates)] : []),
              ...j.bullets.map((b) => new Paragraph({ text: b, bullet: { level: 0 } })),
            ]),
            new Paragraph({ text: "Skills", heading: HeadingLevel.HEADING_1 }),
            new Paragraph("Figma, Prototyping, User research"),
          ],
        },
      ],
    })
  )

// Readable text that isn't a CV, for the "couldn't sort it into sections" fallback.
const notCv = Packer.toBuffer(
  new Docx({
    sections: [
      {
        children: [
          new Paragraph("Banana bread"),
          new Paragraph("Mash three ripe bananas with melted butter. Stir in sugar, one egg and a teaspoon of vanilla."),
          new Paragraph("Fold in flour and baking soda, pour into a loaf tin and bake for an hour until golden on top."),
        ],
      },
    ],
  })
)

writeFileSync(new URL("not-a-cv.docx", out), await notCv)
writeFileSync(new URL("cv-single-column.pdf", out), await renderToBuffer(single))
writeFileSync(new URL("cv-two-column.pdf", out), await renderToBuffer(twoColumn))
writeFileSync(new URL("cv-scanned.pdf", out), await renderToBuffer(scanned))
writeFileSync(new URL("cv-with-dates.docx", out), await docx(true))
writeFileSync(new URL("cv-no-dates.docx", out), await docx(false))
console.log("Fixtures written to e2e/fixtures/")
