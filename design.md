# design.md: Design system for the CV tailoring app

This file is the visual and writing contract for the frontend. Read it fully before writing any UI code. When this file and your habits disagree, this file wins.

## 1. Product context (design from this, not from a template)

- **Subject:** a web app that rewrites a person's CV so it fits one specific job description, and exports an ATS-friendly document.
- **Audience:** job seekers, often stressed, often on a laptop late in the evening, many not native English writers. Some are non-technical.
- **Primary job of the UI:** help someone go from "my CV + a job post" to "a tailored CV I trust" in under five minutes, and make them feel in control of every change.
- **Tone of the product:** a calm, competent tool. Think of a good accounting app or a code review tool: dense where useful, quiet everywhere else. It is not a hype product and not a toy.

The memorable element (the one place we spend boldness) is **the document itself**. The CV is rendered as real paper on a neutral workspace, and keyword matches from the job description are marked on it like a highlighter pen. Everything else stays quiet and disciplined.

## 2. Hard bans

The brief asks for a professional SaaS web app, not a generic "AI website". Do not use any of the following:

- Gradients of any kind (backgrounds, buttons, text, borders, blurs, "mesh" or "aurora" washes).
- Glow, glassmorphism, neon, animated blobs, floating orbs, sparkle icons used as decoration.
- Dark near-black page with a single bright accent. Cream background with serif display and terracotta accent. Both are over-used defaults.
- Identical rounded cards stacked everywhere, one radius for every element, the same soft grey shadow under everything.
- A tracked-out ALL-CAPS eyebrow above every heading. ALL CAPS labels in general.
- Accenting one word in a headline with a different colour or italic.
- Numbered markers (01 / 02 / 03) unless the content really is a sequence (the tailoring steps are; feature lists are not).
- Meta strings joined with middle dots, "WORD — fragment" labels, arrows appended to every button.
- Fade-and-slide-up entrances on every section, hover lift on every card.
- Stock illustrations of robots, brains, or glowing chips. No emoji in the UI.
- Fake testimonials, fake logos, fake user counts, fake "as seen in" bars.

## 3. Design tokens

Define these as CSS variables in `app/globals.css` and map them into the Tailwind theme. Do not hard-code hex values in components.

### Colour (light theme is the primary theme)

| Token | Hex | Use |
|---|---|---|
| `--canvas` | `#F3F4F6` | App background behind panels and paper |
| `--surface` | `#FFFFFF` | Panels, inputs, popovers, the CV paper |
| `--surface-sunken` | `#EBEDF0` | Table headers, inactive tabs, code areas |
| `--ink` | `#1A2230` | Primary text (a blue-slate, not pure black) |
| `--ink-muted` | `#586172` | Secondary text, helper text |
| `--ink-faint` | `#8A93A3` | Placeholders, disabled |
| `--line` | `#DCE0E6` | Borders and dividers |
| `--line-strong` | `#C3C9D2` | Input borders, focused-but-not-active edges |
| `--primary` | `#1D4ED8` | Primary actions, links, focus ring |
| `--primary-hover` | `#1741B5` | Hover and pressed |
| `--primary-soft` | `#E8EEFC` | Selected rows, subtle fills |
| `--mark` | `#FFE27A` | Keyword highlight on the CV preview only |
| `--success` | `#17744A` / soft `#E3F3EA` | Matched, saved, accepted |
| `--warning` | `#9A5B00` / soft `#FBF0DA` | Missing keyword, needs attention |
| `--danger` | `#B42318` / soft `#FCE8E6` | Errors, destructive actions |

Rules:
- `--mark` is reserved for keyword matches on the CV paper. Do not use it as a brand colour.
- Primary blue appears on at most one primary button per screen plus links and focus rings.
- Status is never colour alone: pair it with an icon or text.
- Provide a dark theme via `prefers-color-scheme` with the same tokens re-mapped (canvas `#12151B`, surface `#1A1F28`, ink `#E8EBF0`, primary `#6B93FF`). The CV paper stays white in dark mode, because it represents a printed page.
- Minimum contrast: 4.5:1 for body text, 3:1 for UI borders and large text.

### Typography

- **UI font:** Geist (via `next/font/google`), fallback `ui-sans-serif, system-ui, sans-serif`. One family for the whole interface.
- **CV paper font:** Arimo (metric-compatible with Arial) for the on-screen preview of the default template, so what the user sees matches the exported ATS file.
- No monospace for decoration. Use mono only for genuinely code-like content (none expected).

Type scale (px / line-height / weight):

| Role | Size | Weight |
|---|---|---|
| Page title | 28 / 36 | 600, letter-spacing -0.01em |
| Section title | 20 / 28 | 600 |
| Panel title | 16 / 24 | 600 |
| Body | 15 / 24 | 400 |
| Small / helper | 13 / 20 | 400 |
| Label | 13 / 20 | 500, sentence case |
| Marketing hero (landing only) | 44 / 52 | 600, letter-spacing -0.02em |

Body line length: 70 characters maximum for prose. Use tabular numerals for scores and counts.

### Spacing, radius, elevation

- 4px base grid. Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64.
- **Radius is by role, not one value:** inputs and buttons 6px, panels 8px, popovers and dialogs 10px, tags 4px, the CV paper 2px (paper has near-square corners).
- **Elevation:** panels sit flat with a 1px `--line` border and no shadow. Only popovers, menus and dialogs get a shadow (`0 8px 24px rgba(26,34,48,0.12)`). The CV paper gets a very small shadow (`0 1px 2px rgba(26,34,48,0.08), 0 4px 16px rgba(26,34,48,0.06)`) so it reads as a sheet on a desk.
- Borders carry structure. Prefer a border or whitespace over a fill.

## 4. Layout

### App shell
- Left sidebar, 232px, collapsible below 1024px into a top bar with a menu. Items: My CVs, Tailor a CV, Settings, Help. Plain text items with a 16px outline icon, active item marked by `--primary-soft` fill and a 2px left bar.
- Top bar inside the content area: page title on the left, one primary action on the right.
- Content max width 1200px for lists and settings; the editor workspace uses the full width.

### Core workspace (the main screen)

```
+---------+-----------------------------+-----------------------------+
| sidebar | Editor / Job panel          | Paper preview               |
|         | tabs: Content | Job | Review| [zoom] [template] [export]  |
|         | forms, accordions per       | white A4/Letter sheet,      |
|         | section, sticky save state  | keyword marks, page breaks  |
+---------+-----------------------------+-----------------------------+
```

- Split 45 / 55, panels scroll independently, the preview never scrolls with the form.
- On screens under 1024px: a segmented control switches between Edit and Preview. Never shrink the paper to unreadable size.
- Alignment: left-aligned everywhere in the app. Centre alignment only in the landing hero and empty states.

### Tailoring flow (this one is a real sequence, so numbering is allowed)
Three steps shown as a horizontal stepper at the top of the Tailor page: **Job description, Review changes, Export**. Steps show a check when complete and are clickable when reachable.

- **Job description step:** large textarea (paste), optional fields for job title and company, a "Analyze" primary button. After analysis, show extracted requirements as tags grouped by Required skills, Preferred skills, Responsibilities, Seniority.
- **Review changes step (most important screen):** a change list on the left, one row per rewritten bullet or section. Each row shows original text and proposed text as a plain two-column inline diff (removed text with `--danger-soft` background and strikethrough, added text with `--success-soft`). Per row: Accept, Edit, Reject. Header has "Accept all" and a live counter. Paper preview on the right updates as changes are accepted.
- **Export step:** template choice, file type (DOCX, PDF, plain text), ATS check results, Download button.

### Match score
A compact panel above the preview: score as a plain number with a thin horizontal bar (no donut chart, no gauge), then two lists: Matched keywords (with success icon) and Missing keywords (with warning icon, each with a short suggestion "Add only if true"). The score explains itself: a "How this is calculated" disclosure.

## 5. Components

Build on shadcn/ui primitives (Button, Input, Textarea, Tabs, Accordion, Dialog, Popover, Tooltip, Toast, Badge, Select, Checkbox, Switch, Skeleton) and restyle them to the tokens above. Do not ship default shadcn styling unchanged.

- **Buttons:** Primary (solid `--primary`), Secondary (surface with `--line-strong` border), Ghost (text only), Danger (only inside confirm dialogs). Height 36px default, 32px compact, 44px on touch. Labels are verbs in sentence case.
- **Inputs:** 36px height, `--line-strong` border, 2px `--primary` focus ring with 2px offset. Label above the field, helper text below, error text replaces helper text and uses an icon.
- **Section accordions in the editor:** header row shows section name, item count, and drag handle; content expands in place. Experience and education entries are reorderable with keyboard support.
- **Tags/badges:** 4px radius, 12px text, sentence case, neutral by default; coloured only to show status.
- **Tables (My CVs list):** a real table on desktop with columns Name, Target role, Last edited, Match, and a row action menu. Rows collapse to stacked items on mobile. No card grid.
- **Empty states:** one sentence explaining what the area is for, one button that does the obvious next thing. No illustrations.
- **Toasts:** bottom right, auto-dismiss in 5 seconds, include an Undo when the action is reversible.
- **Dialogs:** only for destructive confirmation and for the privacy notice on first AI use. Never for forms that deserve a page.
- **Loading:** skeletons shaped like the final content for lists and the paper; for AI generation show a determinate-feeling progress list (Analysing the job, Matching your experience, Rewriting sections) with the current step marked. No spinners alone, no animated sparkles.

## 6. Motion

- Motion answers an action. Allowed: accordion expand (150ms), dialog and popover open (120ms), toast enter, row highlight when a change is accepted (one 300ms fade of `--success-soft`).
- Not allowed: entrance animations on page load, scroll-triggered reveals, hover lift, parallax, looping animation.
- Honour `prefers-reduced-motion`: remove all non-essential transitions.

## 7. Landing page (keep it short and honest)

Sections, in order: Hero, How it works (3 real steps, numbering allowed), ATS and truthfulness promise, Privacy summary, FAQ, Footer. No pricing table until pricing exists.

- **Hero:** left-aligned headline and sub-copy on the left, on the right a real static screenshot-style rendering of the workspace (built in HTML, not an image): paper preview with highlighted keywords next to the change list. This is the hero's proof. One primary button ("Tailor my CV") and one text link ("See how it works").
- Headline direction: plain and specific, for example "Tailor your CV to each job without rewriting it by hand." Do not use "Supercharge", "Unlock", "AI-powered" as the lead, or "Land your dream job".
- No logo wall, no stats strip, no testimonial carousel.

## 8. Voice and microcopy

- Sentence case everywhere. Active voice. Plain verbs.
- Name things by what the user understands: "Job description", "Tailored CV", "Missing keywords". Not "prompt", "inference", "tokens", "payload".
- A button says exactly what happens: "Analyze job description", "Accept change", "Download DOCX". The success message reuses the same word: "Change accepted".
- Errors say what happened and what to do, and do not apologise: "The file couldn't be read. Upload a PDF or DOCX that contains selectable text, or enter your details manually."
- AI-specific honesty copy, used consistently:
  - Next to any generated text: "Suggested rewrite. Check it matches your real experience."
  - On missing keywords: "Add this only if it is true for you."
  - Never say the tool "guarantees" interviews or ATS passing. Say "built to be readable by applicant tracking systems".
- Empty and first-run states explain the next step in one sentence.

## 9. Accessibility and quality floor

- WCAG 2.2 AA. Every interactive element reachable and operable by keyboard, with a visible focus ring.
- Semantic landmarks, one `h1` per page, form labels bound to inputs, `aria-live` for toasts and generation progress.
- Diff view must not depend on colour: removed text is struck through, added text is underlined or prefixed with a visually hidden "added".
- Responsive from 360px wide. Touch targets at least 44px on mobile.
- Test at 125% and 200% zoom.

## 10. The CV paper and exported templates (ATS rules)

- Single column. No tables, text boxes, icons, images, headers/footers carrying content, or multi-column skill grids.
- Standard headings: Summary, Experience, Education, Skills, Certifications, Projects.
- Fonts: Arial (or Arimo in preview), 10.5 to 11pt body, 14 to 16pt name. Black text on white.
- Dates in one consistent format (for example "Mar 2021 – Jun 2024").
- Bullets are real list items using the standard bullet character.
- Contact details are in the body, not in a document header.
- Provide three templates that differ only in spacing, heading treatment (bold rule, plain bold, small caps are not allowed, so use plain bold or a thin rule) and name size: **Classic**, **Compact**, **Spacious**.
- The preview and the DOCX/PDF exports must be generated from the same CV JSON and look the same.

## 11. Process requirement for the agent

Before writing UI code, follow the `frontend-design` skill's two-pass process:

1. Write a short design plan to `docs/design-plan.md` restating the tokens above, plus ASCII wireframes for: workspace, review changes step, My CVs list, landing hero.
2. Review the plan against section 2 (hard bans) and against the brief; list anything you changed and why.
3. Only then build.

During the build, take screenshots when the environment supports it and critique them against this file. Remove one decoration before calling a screen done.
