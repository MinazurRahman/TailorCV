# Design plan

Client brief: `design.md`. Where this plan and `design.md` disagree, `design.md` wins.

## Subject, audience, job

- **Subject:** rewriting one person's CV to fit one job post, then exporting an ATS-readable file.
- **Audience:** tired job seekers on a laptop in the evening. Many are not native English speakers, and some are non-technical.
- **Primary job:** get from "my CV + a job post" to "a tailored CV I trust" in five minutes, with the user approving every change.

## Point of view

This is a desk with a sheet of paper on it. The interface around the paper is a quiet tool, closer to a ledger or a code review screen than a marketing site. The only bold element is the document: a white, near-square sheet with a small shadow, where job keywords show as yellow highlighter marks. Everything else is grey-blue slate, hairline borders and black-on-white text.

## Tokens

### Colour

| Token | Light | Dark | Role |
|---|---|---|---|
| `--canvas` | `#F3F4F6` | `#12151B` | desk behind panels and paper |
| `--surface` | `#FFFFFF` | `#1A1F28` | panels, inputs, popovers |
| `--surface-sunken` | `#EBEDF0` | `#151920` | table headers, inactive tabs |
| `--ink` | `#1A2230` | `#E8EBF0` | primary text |
| `--ink-muted` | `#586172` | `#A3ABB8` | helper text |
| `--ink-faint` | `#8A93A3` | `#6B7484` | placeholders, disabled |
| `--line` | `#DCE0E6` | `#2A303B` | dividers, panel borders |
| `--line-strong` | `#C3C9D2` | `#3B4350` | input borders |
| `--primary` | `#1D4ED8` | `#6B93FF` | one primary button, links, focus |
| `--primary-hover` | `#1741B5` | `#8AABFF` | hover, pressed |
| `--primary-soft` | `#E8EEFC` | `#1E2A45` | selected nav item and rows |
| `--mark` | `#FFE27A` | `#FFE27A` | keyword marks on the paper only |
| `--success` / soft | `#17744A` / `#E3F3EA` | `#4CC38A` / `#16301F` | matched, accepted |
| `--warning` / soft | `#9A5B00` / `#FBF0DA` | `#E0A23A` / `#33260F` | missing, attention |
| `--danger` / soft | `#B42318` / `#FCE8E6` | `#F27066` / `#3A1A18` | errors, destructive |
| `--paper` / `--paper-ink` | `#FFFFFF` / `#000000` | same | the CV sheet stays white in dark mode |

`design.md` only gives the dark canvas, surface, ink and primary values. I derived the other dark values to keep the same roles and to meet 4.5:1 for text and 3:1 for borders against `#1A1F28`.

### Type

- **Geist** for the interface: one family, with weights 400, 500 and 600 only.
- **Arimo** for the CV paper only, because it has Arial's metrics and matches the export.
- Scale: hero 44/52, page title 28/36, section title 20/28, panel title 16/24, body 15/24, small 13/20, label 13/20 at weight 500. Scores and counts use `tabular-nums`. Prose stops at 70ch.

### Radius by role

Tag 4, input and button 6, panel 8, popover and dialog 10, paper 2.

### Elevation

Panels are flat with a 1px `--line` border. Popovers use `0 8px 24px rgba(26,34,48,.12)`. The paper uses `0 1px 2px rgba(26,34,48,.08), 0 4px 16px rgba(26,34,48,.06)`. Nothing else gets a shadow.

### Spacing

Spacing follows a 4px grid: 4, 8, 12, 16, 24, 32, 48, 64. Tailwind's default scale already covers these steps (1, 2, 3, 4, 6, 8, 12, 16), so I'm not adding custom spacing tokens.

## Layout

All app content is left-aligned. Centring is used only in the landing hero's narrow mobile stack and in empty states.

### App shell (desktop ≥1024px)

```
+------------------+-----------------------------------------------------+
| TailorCV         |  My CVs                                [ New CV ]   |  <- top bar, h1 + one primary action
|                  +-----------------------------------------------------+
| [#] My CVs       |                                                     |
|  [] Tailor a CV  |  content (max 1200px; workspace uses full width)    |
|  [] Settings     |                                                     |
|  [] Help         |                                                     |
|                  |                                                     |
| Stored in this   |                                                     |
| browser only.    |                                                     |
+------------------+-----------------------------------------------------+
  232px, surface, right border; active item = primary-soft fill + 2px left bar
```

### App shell (<1024px)

```
+--------------------------------------+
| TailorCV                  [ Menu ]   |   44px touch targets
+--------------------------------------+
| My CVs                               |
| [ New CV ]                           |
| content                              |
+--------------------------------------+
Menu opens a sheet listing the same four items.
```

### Workspace `/cvs/[id]`

```
+---------+------------------------------+----------------------------------+
| sidebar | Senior designer CV   Saved   |  [-] 100% [+]  Classic v  Export |
|         +------------------------------+----------------------------------+
|         | [Content] [Job] [Review]     | canvas                           |
|         |                              |   +----------------------------+ |
|         | > Basic information          |   | Jane Doe                   | |
|         | v Experience (3)       ::    |   | jane@... London            | |
|         |   :: Acme Ltd, Designer      |   | Experience                 | |
|         |   :: Beta Co, Junior         |   | - Led ==Figma== redesign   | |
|         | > Education (1)        ::    |   |                            | |
|         | > Skills (12)                |   +----------------------------+ |
|         |   (scrolls on its own)       |   (scrolls on its own)           |
+---------+------------------------------+----------------------------------+
            45%                            55%
Under 1024px: segmented control [Edit | Preview] replaces the split.
```

### Tailor: review changes step

```
  (1) Job description ✓ ——— (2) Review changes ——— (3) Export
+-------------------------------------------+----------------------------------+
| Changes  4 of 11 accepted   [Accept all]  | Match 62 → 78  [=======---]      |
|-------------------------------------------| Matched (9)  ✓ Figma ✓ ...       |
| Experience › Acme Ltd › bullet 2          | Missing (3)  ! Jira  Add only    |
| Before                | After             |              if true for you     |
| ~~Made~~ designs for  | Led the ++Figma++ |----------------------------------|
| the app               | redesign of ...   |   +----------------------------+ |
| Suggested rewrite. Check it matches your  |   | paper preview, updates     | |
| real experience.                          |   | when you accept            | |
|        [Accept change] [Edit] [Reject]    |   +----------------------------+ |
|-------------------------------------------|                                  |
| ! Flagged: adds "40%", not in your CV     |                                  |
|   ... (never included in Accept all)      |                                  |
+-------------------------------------------+----------------------------------+
```

### My CVs list

```
 My CVs                                                   [ New CV ]
+--------------------------------------------------------------------+
| Name               | Target role          | Last edited | Match |  |
|--------------------+----------------------+-------------+-------+--|
| Main CV            | None                 | 12 Dec 2026 |   None| ⋯|
| Main CV for Stripe | Product designer     | 18 Dec 2026 |    78 | ⋯|
+--------------------------------------------------------------------+
Mobile: each row becomes a stacked block (name bold, role + date as two muted lines), with a divider between rows.
Empty: "Your CVs are stored in this browser. Create one to get started." [ New CV ]
```

### Landing hero

```
+-------------------------------------------------------------------------+
| TailorCV                                     How it works  Privacy  Help |
+-------------------------------------------------------------------------+
| Tailor your CV to each job        | +----------+ +-------------------+   |
| without rewriting it by hand.     | | Change   | | paper w/ ==marks==|   |
|                                   | | list     | |                   |   |
| Paste a job description, review   | | before/  | |                   |   |
| each suggested change, export an  | | after    | |                   |   |
| ATS-readable file.                | +----------+ +-------------------+   |
| [ Tailor my CV ]  See how it works|   (static HTML, aria-hidden)         |
+-------------------------------------------------------------------------+
```

## Principles

1. The paper is the one bold element. The chrome stays grey, flat and bordered.
2. Borders carry structure, not fills or shadows.
3. Each screen has one blue button. Everything else is secondary or ghost.
4. Every status has an icon or word next to its colour.
5. Copy is plain, uses sentence case, and buttons name the exact action.

## Review against the hard bans and the brief

My first draft had several defaults. I removed them:

| First draft | Problem | Change |
|---|---|---|
| Sidebar logo as a blue rounded tile with a sparkle/document glyph and the app name | A decorative icon tile is SaaS-kit chrome, and sparkles are banned | Plain text wordmark "TailorCV" at 16/600. No logo mark. |
| Stepper with filled numbered circles joined by a coloured progress bar | Close to a template wizard, and colour fills carried status | Plain text steps with a small number, or a check icon when complete. A thin `--line` rule joins them, and the current step uses ink plus `aria-current="step"`. |
| Sidebar footer card: "Your data is private" with a shield icon on a tinted fill | A card with an icon and fill is decoration | One line of muted 13px text with no icon or box: "Stored in this browser only." |
| Top bar with a breadcrumb trail plus a page subtitle | Extra labels above the content | The h1 alone. A subtitle appears only when it tells the user what to do next. |
| Match score shown as a large 48px number | The big-number hero stat is a default treatment | 20px tabular number next to a thin 4px bar, as the brief says |
| Landing hero illustration framed in a rounded browser mockup with traffic-light dots | Faux chrome is decoration | Change list and paper sit straight on a `--canvas` block with a 1px border |
| Hover background on table rows plus a shadow on hover | Hover lift is banned | Hover changes the background to `--surface-sunken`, with no shadow or translate |
| Single 8px radius in Tailwind config | One radius for everything is banned | Named radii: `rounded-tag`, `rounded-control`, `rounded-panel`, `rounded-popover`, `rounded-paper` |

Checked and clean: no gradients, no glow, no ALL CAPS, no eyebrows, no middle-dot meta strings, no arrows on buttons, no entrance animations, no emoji, no fake social proof. Numbers appear only in the tailoring stepper and in "How it works" on the landing page, both of which are real sequences.

## Build notes

- Tokens live once in `globals.css` (`:root`, then dark via `prefers-color-scheme`) and are exposed to Tailwind v4 through `@theme inline`. Components use classes like `bg-surface`, `text-ink-muted`, `border-line` and `rounded-control`, never hex values.
- The motion allowlist uses only `--dur-fast` (120ms) and `--dur-accordion` (150ms). Under `prefers-reduced-motion` the global rule sets durations to 0.

## Phase 2: My CVs list and editor

### My CVs

```
 My CVs                                                    [ New CV v ]
+----------------------------------------------------------------------+
| Name                | Target role      | Last edited  | Match |      |  <- surface-sunken header, 13/500
|---------------------+------------------+--------------+-------+------|
| Main CV             | Not tailored     | 19 Dec 2026  |  None | [⋯] |
| Main CV (copy)      | Not tailored     | 18 Dec 2026  |  None | [⋯] |
+----------------------------------------------------------------------+
New CV opens a menu: "Start from scratch", "Upload a CV" (disabled until Phase 6).
Row menu: Open, Rename (inline, in the row), Duplicate, Delete (confirm dialog, then toast with Undo).
<640px: same rows as a stacked list (name, then target role and date as muted lines, menu on the right).
```

### Editor (left panel of the workspace)

```
 Main CV                                              ✓ Saved
+--------------------------------------+------------------------------+
| v Basic information                  |  paper (Phase 3)             |
|   Full name        Headline          |                              |
|   Email            Phone             |                              |
|   Location                           |                              |
|   Links  [label] [address] [Remove]  |                              |
| > Summary                            |                              |
| v Experience            2 entries    |                              |
|   +--------------------------------+ |                              |
|   | :: Product designer, Acme  [v] | |                              |
|   |    Mar 2021 – Present          | |                              |
|   |   Job title       Company      | |                              |
|   |   Start [Mon][Yr] End [Mon][Yr]| |                              |
|   |   ( ) I currently work here    | |                              |
|   |   :: [bullet text........] [x] | |                              |
|   |   Add bullet                   | |                              |
|   |   Remove entry                 | |                              |
|   +--------------------------------+ |                              |
|   :: Junior designer, Beta    [>]    |                              |
|   Add experience                     |                              |
+--------------------------------------+------------------------------+
```

### Review against the brief

| First pass | Problem | Change |
|---|---|---|
| Each experience entry as its own card with a shadow | Identical stacked cards are a hard ban | Entries are rows in one bordered list, divided by hairlines. Only the open entry shows its fields. |
| Entry summary line "Product designer · Acme · 2021–Present" | Middle-dot meta string is a hard ban | Two lines: "Product designer, Acme Ltd", then the date range in muted text |
| Plus icon on every "Add" button, coloured primary | Too many blue elements; at most one primary per screen | Add buttons are ghost buttons with a plain label, for example "Add experience". The editor has no primary button. |
| Custom date picker popover | Heavy for picking a month | Two native selects (month, year). They're keyboard-friendly, native on phones, and the month is optional for year-only dates. |
| Toast "Saved!" after every keystroke | Noisy, and the work is already saved | A quiet "Saved" status with a check icon in the header. It changes to a danger message only if the browser refuses to store data. |
| Character counters under every field | Decoration with no decision attached | Removed. Length guidance moves to the Phase 3 ATS check. |

## Phase 3: Paper preview and export

### Preview pane (right side of the workspace)

```
+------------------------------------------------------------------+
| [-] 90% [+]        Template [Classic v]   Paper [A4 v]    2 pages |  <- surface toolbar, bottom border
+------------------------------------------------------------------+
|  canvas                                                          |
|        +------------------------------+                          |
|        | Jane Doe                     |  white sheet, 2px radius,|
|        | jane@... | Leeds, UK         |  paper shadow, real page |
|        | Experience                   |  size in pt, Arimo       |
|        | ---------------------------- |                          |
|        +------------------------------+                          |
|                 Page 1 of 2                                      |
|        +------------------------------+                          |
|        | ...                          |                          |
+------------------------------------------------------------------+
Default zoom fits the sheet to the pane, never below 50%; at phone width the pane scrolls sideways inside itself.
```

### Export page `/cvs/[id]/export`

```
 Export Main CV                                     [Back to editor]
+---------------------------------+--------------------------------+
| Template                         | preview pane (zoom only)       |
|  (o) Classic   Balanced spacing  |                                |
|  ( ) Compact   Tighter spacing   |                                |
|  ( ) Spacious  Generous spacing  |                                |
| Paper size  (o) A4  ( ) Letter   |                                |
| File type                        |                                |
|  (o) DOCX       Best for most... |                                |
|  ( ) PDF        Layout stays...  |                                |
|  ( ) Plain text For pasting...   |                                |
| ATS check          6 of 7 passed |                                |
|  [check] Single-column layout    |                                |
|  [!] Contact details             |                                |
|      Add a phone number in ...   |                                |
| [ Download DOCX ]                |                                |
+---------------------------------+--------------------------------+
```

### Review against the brief

| First pass | Problem | Change |
|---|---|---|
| An "ATS score 86/100" as a large number above the checks | Invented precision, a big-number hero stat, and it implies a guarantee | No score. The list says how many checks passed and what to fix, in words. |
| File type cards with Word and PDF logo icons | Logo decoration, plus third-party marks | Plain radio rows with a one-line purpose for each format |
| "Download ↓" with an arrow icon | Arrows appended to buttons are banned | "Download DOCX". The label names the format and changes with the choice. |
| Template thumbnails as mini rendered CVs | Three near-identical small images add little; the real preview is right beside it | Radio rows with a short description. Choosing one updates the full-size preview at once. |
| Drop shadow under the toolbar | Panels sit flat | Toolbar has a bottom border only |

## Phase 5: Tailor flow

The same workspace frame as the editor: a header with the h1, a stepper row, then a 45/55 split. The right side always shows the match panel above the paper. Keyword matches on the paper use the `--mark` highlighter, the one bold element.

### Step 1: Job description

```
 Tailor a CV
 (1) Job description ── (2) Review changes ── (3) Export
+--------------------------------------------+------------------------------------+
| CV to tailor   [Main CV            v]      | Match  42   [====------]           |
| Job description                            | ✓ Figma  ✓ Prototyping             |
| [ large textarea .......................]  | ! Jira   ! SQL     (missing)       |
| [ ....................................... ]| How this is calculated ▸           |
| 3,210 of 15,000 characters                 |------------------------------------|
| Job title (optional)  Company (optional)   |   paper with ==Figma== marks       |
| [Analyze job description]                  |                                    |
|--------------------------------------------|                                    |
| Requirements (after analysis)              |                                    |
|  Required skills  [Figma ×][SQL ×] [+ add] |                                    |
|  Preferred skills [Jira ×]                 |                                    |
|  Responsibilities: plain list              |                                    |
|  Seniority: Senior                         |                                    |
| Missing keywords                           |                                    |
|  [ ] I have this: SQL                      |                                    |
|      Add this only if it is true for you.  |                                    |
| [Suggest changes]                          |                                    |
+--------------------------------------------+------------------------------------+
While waiting: a progress list (Analyzing the job / Matching your experience / Rewriting sections) with the current step marked in words, aria-live.
```

### Step 2: Review changes

```
+--------------------------------------------+------------------------------------+
| 3 accepted, 1 rejected, 7 to review        | Match 42 → 61  [======----]        |
| [Accept all]  (flagged changes excluded)    |------------------------------------|
|--------------------------------------------|   paper updates as changes are     |
| Experience › Designer, Acme › bullet 2     |   accepted                         |
| Before               | After               |                                    |
| ~~Made~~ designs     | ++Created++ designs |                                    |
| Starts with a stronger verb.               |                                    |
| Suggested rewrite. Check it matches your real experience.                       |
| [Accept change] [Edit] [Reject]            |                                    |
|--------------------------------------------|                                    |
| ! Flagged: Adds "25%", which isn't in your CV.                                  |
|   ... Accept only after checking           |                                    |
|--------------------------------------------|                                    |
| [Save tailored CV]                         |                                    |
+--------------------------------------------+------------------------------------+
```

### Step 3: Export
The Phase 3 export panel and preview for the new tailored CV, plus a link to open it in the editor.

### Review against the brief

| First pass | Problem | Change |
|---|---|---|
| Match score as a circular gauge with a big percentage | design.md bans donut charts and gauges | A plain 20px number with a 4px bar; before → after as text |
| Coloured left border on each change row to show status | Status by colour alone, and a decorative stripe | Status is a word with an icon ("Accepted", "Rejected", "Flagged") plus the row's button state |
| Green/red text for added/removed words | Colour alone | Removed words are struck through on `--danger-soft`; added words are underlined on `--success-soft` with a visually hidden "added" / "removed" |
| A sparkle icon on "Suggest changes" | Sparkle icons used as decoration are banned | Plain label |
| Tags for responsibilities | Long sentences in chips are unreadable | Responsibilities are a plain bulleted list; only short terms are tags |
| A confetti or success animation when the CV is saved | No celebratory motion | One toast: "Tailored CV saved" |

## Phase 6: Import a CV

```
 Import a CV
+------------------------------------------------------+
|            Drag a PDF or DOCX here, or               |   dashed border: this one really is a drop target
|                 [ Choose a file ]                     |
|  Up to 5 MB and 10 pages. Read in this browser...    |
+------------------------------------------------------+
 progress: (•) Reading your file  ( ) Sorting it into sections
 on failure: [!] message from design.md 8 voice
             [Choose another file]  Enter details manually
             Text read from your file  [Copy text]
             [ read-only text ............................ ]
```
In the editor, a CV made from a file shows a primary-soft note: "Imported from your file. Check each section." It lists what the parser was unsure about, plus "I've checked it".

| Considered or built | Problem | Change |
|---|---|---|
| Upload icon (cloud with arrow) above the drop text (considered) | A decorative icon; the words already say what to do | Not used |
| A determinate percentage bar while reading (considered) | Reading takes about a second; a fake percentage would be invented precision | The two-step progress list from the tailor flow instead |
| A page subtitle repeating the drop zone's explanation (built) | Says the same thing twice | Removed (this phase's decoration cut) |

---

## Landing page v2 and logo (requested after Phase 8)

The request: the landing page looked empty; make it clear what TailorCV does and how someone would use it, and add a logo for the nav and the browser tab.

### Plan

- **Tokens:** unchanged. Canvas `#F3F4F6`, surface `#FFFFFF`, ink `#1A2230`, ink-muted `#586172`, primary `#1D4ED8`, mark `#FFE27A`. Geist for UI, Arimo on the paper.
- **Logo:** a white sheet with a folded corner and three text lines, the middle one under a highlighter stroke, on a solid primary-blue tile. It is the product's one bold element (the document with marked keywords) reduced to 24px. Fixed colours, so it reads on light and dark tab bars. Wordmark "TailorCV" in Geist 600 next to it.
- **Hero:** same headline and buttons. The proof gets bigger and tells the whole story in one still: the job's requirements (matched and missing), the paper with marked keywords, the match score before and after, and one change waiting for a decision. One short line under the buttons states the real terms: free, no account, PDF or DOCX.
- **How it works:** the three real steps, each with a small still of that step's actual UI above its text (the upload, the requirements check, the review and download). Numbering stays because it is a sequence.
- **What you can use it for:** four real situations, as a plain two-column list with a rule on the left of each item, not cards.
- **Promise:** each claim gets its evidence: a flagged change as the app shows it, and the plain text an applicant tracking system reads.
- **Privacy, FAQ:** unchanged.
- **Closing:** one sentence and two actions: "Upload my CV" (secondary button) and "Start from scratch" (text link). The hero keeps the only primary button.

```
Hero (lg)
+------------------------------+-------------------------------------------+
| H1 Tailor your CV to each    |  [Job requirements]   +------------------+ |
|    job without rewriting it  |   ✓ Figma ✓ Research  | Jane Doe  paper  | |
| sub-copy                     |   ! Jira (missing)    | ==marked== words | |
| [Tailor my CV] See how it... |  [Match 54 → 78]      |                  | |
| Free. No account. PDF/DOCX.  |  [change row: Accept/Edit/Reject] ------+ |
+------------------------------+-------------------------------------------+
How it works:   [still 1] [still 2] [still 3]   then  1 / 2 / 3 text
Use it for:     | Several applications | Career change |
                | An old PDF           | Job portals   |
Promise:        claim + flagged-change still | claim + plain-text still
Privacy, FAQ, closing line + actions, footer
```

### Review against design.md

| First pass | Problem | Change |
|---|---|---|
| Feature grid with an icon on each card | The identical-card kit (section 2) | A plain list with a left rule; situations, not features |
| Match score as a big number in the hero | The default stat treatment | Shown small, inside the still, as the app shows it |
| Outline sheet as the logo | At nav size it looked like the lucide page icon next to "My CVs": no identity | Solid blue tile behind the sheet. The logo is brand, not a button, so it doesn't count against the one-primary-button rule |
| Each step still inside a grey box | A box around a box | Removed the grey box (this pass's removed decoration) |
| Yellow highlight in the logo | `--mark` is reserved for keyword matches on the paper | Kept on purpose: the logo is a picture of the paper with a match marked. Nowhere else in the chrome uses yellow |
| A second primary button in the closing section | One primary per screen | Secondary button and a text link |
| New sections beyond section 7's list | Section 7 says keep it short | The user asked for more explanation. Every new block shows real product behaviour; no stats, logos or testimonials |

---

## Links and Profile templates (requested after Phase 8)

The request: people's CVs carry links (LinkedIn, GitHub, portfolio, a project's live site and code) and some want a photo.

- **Links:** the email, profile links and project links are real hyperlinks in the preview, DOCX and PDF. The visible text stays the address itself (not "GitHub"), because tracking systems and printed copies only see the text. Links are black and underlined, matching the black-on-white rule. Projects have a "Live link" and a "Code link". Only http(s) and mailto addresses become links (`safeHref`).
- **Photo:** an optional photo in Basic information, cropped square, 320 px, re-encoded as JPEG in the browser (drops EXIF and GPS). It's never sent to the server.
- **Profile** (photo above a centred name, ruled headings) and **Profile compact** (photo above a left-aligned name, compact spacing).

### Review against design.md

| Rule | Conflict | Decision |
|---|---|---|
| Section 10: no images | The user asked for photo templates | Opt-in only. The photo is an inline image in its own paragraph (never floating, in a header or a text box), so reading order and the single column are unchanged. The three original templates never show it. The ATS check warns whenever a photo is shown, and the editor says many UK, US and Canadian employers prefer no photo. |
| Section 10: templates differ only in spacing, headings and name size | The Profile templates add a photo and header alignment | Kept as small as that: same fonts, same single column, same headings |
| Black text on white | Word's default hyperlink style is blue | Links stay black, underlined |

---

## Landing page v3 (requested: "bland, too much text")

### Plan

- **Less reading, more product:** every section loses roughly half its words. Explanations move into product stills and components people can use.
- **Hero:** a larger display size on desktop (56 px), one sentence of sub-copy, three short facts with check icons under the buttons. The proof becomes a layered desk: the CV paper behind, with the requirements card, match score and a change row overlapping its edges like sheets on a desk (popover shadow, because they sit above the paper).
- **How it works:** a real Tabs component. Three numbered steps on the left (a real sequence), and the selected step's still large on the right. One sentence per step.
- **When it helps:** four situations, each with a line icon on a soft blue square, a title and one short line.
- **Promise:** a full-width ink band (`--ink` fill, `--canvas` text) so the page has one strong change of rhythm. The two evidence stills sit on it.
- **Privacy:** three icon facts in a row instead of a paragraph.
- **FAQ:** the existing Accordion; questions only until opened.
- **Closing:** a `--primary-soft` band with the headline and the primary button. It's the only other primary button, a full page away from the hero's.

```
[nav]
H1 (56) ................  [ paper (back) ........... ]
one sentence             [req card]       [ match ]
[Tailor my CV] link      [   change row overlapping  ]
✓ Free  ✓ No account  ✓ PDF or Word
---------------------------------------------------------
How it works   (1) Add your CV      | [ large still ]
               (2) Paste the job    |
               (3) Review, download |
---------------------------------------------------------
When it helps  [icon] title  [icon] title  [icon] ...
=========== ink band: two promises with stills ==========
Privacy: [lock] [no account] [delete]
FAQ accordion
[ primary-soft band: Start with the CV you have  (button) ]
```

### Review against design.md

| First pass | Problem | Change |
|---|---|---|
| A blue gradient behind the hero | Section 2 bans gradients | Solid canvas; depth comes from overlapping layers instead |
| Fade-in on each section as you scroll | Section 6 bans scroll reveals | No entrance motion. The only motion is the tab switch, which answers a click |
| Icon cards for "When it helps" | The card kit | No card boxes: an icon square, then text on the page |
| A dark band | "Dark page with one bright accent" | It's one band, in the ink slate, with no neon accent; the page stays light |

---

## Bullet coach, Applications board, cover letters

- **Coach tips** sit directly under the bullet they're about: a small lightbulb, muted text, one line per tip. Never a modal or a score. The wording names what to fix and gives plain verbs as examples (Built, Wrote, Ran, Fixed), never seniority verbs, matching the tailoring honesty rule.
- **Applications** is a five-column board on wide screens. It becomes two columns, then one, as the screen narrows. The status changes with a native select instead of drag and drop, so it's keyboard- and screen-reader-friendly and needs no new dependency. The columns are sunken panels and the cards are bordered surfaces: structure, not decoration.
- **Cover letter** reuses the workspace frame: the letter's paragraphs on the left, the letter on paper on the right, in the CV's own template so the pair matches. Flags use the same warning style as flagged tailoring changes.
