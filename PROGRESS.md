# Progress

**Rule:** `SECURITY.md` is binding alongside `design.md`. No phase is complete unless its security acceptance checks (listed per phase in `TASKS.md`) pass.

## Completed

- **Phase 0: setup.** Next.js 16.5 (App Router, Turbopack), React 19, TypeScript strict, Tailwind v4, ESLint, shadcn/ui (Base UI flavour), Zod 4, Zustand 5, React Hook Form, lucide-react, dnd-kit, Vitest, Playwright. Scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `e2e`. `.env.example` added; `.env*` ignored except the example.
- **Phase 1: design plan, tokens, shell.** `docs/design-plan.md` (tokens, type, wireframes, review against the hard bans). Tokens are in `src/app/globals.css`, mapped to Tailwind via `@theme inline`. The shadcn primitives are restyled, and the app shell has a sidebar at 1024px and above, with a top bar and menu sheet below that. The route placeholders exist, and `/design-check` returns 404 in production.
- **Phase 2: CV data model and editor.** The Zod schema, types and validation messages are in `src/lib/schema/cv.ts`. A Zustand store saves to localStorage with version 1 migration, and unreadable records are quarantined rather than deleted. My CVs has a responsive table, the New CV menu, inline rename, duplicate, and delete with confirmation and Undo. The editor at `/cvs/[id]` has section accordions, add and remove with Undo, keyboard and pointer reordering of entries and bullets, month/year dates with a Present switch, validation messages and a save status.
- **Security audit of Phases 0 to 3 (2026-12-19).** SECURITY.md arrived during Phase 3, so I audited the finished phases against it. Gaps found and fixed:
  - **Phase 0:**
    - No `react/no-danger` rule. It's now an error, and `no-console` is an error in API, AI and security code.
    - No secret scanning. Added `scripts/check-secrets.mjs`, which checks key patterns plus the literal values in local env files. It runs as a pre-commit hook (`.githooks`, enabled with `npm run hooks`) and on the build output in CI (`npm run check:secrets`). gitleaks also runs in CI.
    - No lockfile/audit policy. CI uses `npm ci`, `npm audit --audit-level=high` and `npm audit signatures`. Dependabot is on, and `.npmrc` sets `ignore-scripts=true`.
    - `.gitignore` was untested. A test now checks it.
  - **Phases 1 and 2:**
    - No `dangerouslySetInnerHTML` and no logging. Nothing to fix.
    - The CSP and security headers aren't built yet. TASKS.md now places them in Phase 4, with Turnstile.
  - **Phase 3:**
    - Export builders didn't strip control, zero-width or bidi-override characters (section 4.4). Fixed in the shared document model, with tests.
- **Phase 3: paper preview, templates and export.**
  - **Shared document model:** `src/lib/export/document.ts` feeds the paper preview, DOCX (`docx`), PDF (`@react-pdf/renderer`, embedded Arimo) and TXT, so all four have the same content and order.
  - **Templates:** Classic, Compact and Spacious are defined in points and shared by every renderer.
  - **Preview:** real A4/Letter pages, measured and split with the same keep-with-next rules the exports use, plus zoom.
  - **ATS check:** `src/lib/export/atsCheck.ts`.
  - **Export page:** `/cvs/[id]/export`.
  - **Tests:** unit tests read the generated DOCX back with mammoth and the PDF with pdf.js, checking text, reading order, real list items and Heading 1. An e2e test downloads a DOCX and checks its text.

## Current phase

Waiting for review of Phase 3.

## Decisions

| Decision | Reason |
|---|---|
| `--line-strong` is `#858E9E` (light) / `#646D7D` (dark) instead of `#C3C9D2` | `#C3C9D2` is 1.7:1 on white. design.md also requires 3:1 for UI borders, and input borders are the only cue that a field is a field. Approved on 2026-12-19. |
| Dark values for tokens design.md doesn't list were derived by me | design.md only gives canvas, surface, ink and primary. The rest are chosen to pass the same contrast pairs; `src/app/tokens.test.ts` checks both themes. |
| `--on-primary` token (white in light, `#12151B` in dark) | White on the dark primary `#6B93FF` is about 2.9:1, which fails. Dark text on it is 6.3:1. |
| One global `:focus-visible` rule (2px primary outline, 2px offset) | Replaces shadcn's per-component focus rings, so every focusable element gets the ring from design.md, including links. |
| Underline tabs instead of shadcn's pill tabs | Pills are a filled-chip look. The active tab is marked with a 2px ink bar plus weight, so state is not colour alone. |
| Spacing uses Tailwind's default 4px scale | It already covers 4/8/12/16/24/32/48/64. Custom spacing tokens would be duplicates. |
| `cn` is configured with the custom font sizes and radii (`src/lib/utils.ts`) | Without it, class merging treats `text-small` as a colour and drops `text-on-primary`. A unit test covers this. |
| shadcn's `cn` package (from `shadcn-ui/cn`) is kept | It's what the current shadcn CLI installs. It's a drop-in for clsx + tailwind-merge. |
| `next-themes` removed | Dark mode follows `prefers-color-scheme` only, per design.md. There's no theme toggle. |
| Folders from TASKS.md (`api/ai/*`, `lib/schema`, `lib/ai`, `lib/parse`, `lib/export`, `lib/match`, `store`, `components/cv`) are created in the phase that fills them | Git doesn't track empty folders, and placeholder files would be dead code. |
| Removed decoration: the dashed border on empty states | A dashed outline reads as a drop zone. Empty states now use the plain panel border. |
| Bullets and details are `{ id, text }` objects, not plain strings | Drag-and-drop needs stable ids, and Phase 5 change tracking can point at a bullet that has moved. |
| Education entries also have `current` (Present) | People still studying need it, and it reuses the same date-range fields and checks. |
| Dates are stored as `""`, `"YYYY"` or `"YYYY-MM"` | CVs often give year-only education dates. Display is always "Mar 2021 – Jun 2024" or "2015 – 2019". |
| Month/year dates use two native `<select>`s, not the Base UI Select | They're keyboard- and screen-reader-friendly with no extra code, and use the native picker on phones. `<input type="month">` isn't supported in Safari or Firefox desktop. |
| The editor writes straight to the store on every change instead of using React Hook Form | Autosave on each keystroke means the store is the form state; RHF would only add syncing. RHF stays available for standalone forms such as the job description step. |
| Validation never blocks saving | Drafts are always saved. `cvIssues()` shows messages, keyed by entry id so they follow entries when reordered. Text-field errors appear after the field is left; date errors appear immediately. |
| Skills are edited as a comma-separated field | Simplest input that works with a keyboard. The text is stored split but untrimmed so spaces inside a skill name survive typing, and it gets trimmed on export. |
| Sections have a fixed order; only entries and bullets reorder | design.md section 10 fixes the standard headings and their order for ATS parsing. |
| "Upload a CV" is shown in the New CV menu but disabled | design.md wants both choices visible. Upload is built in Phase 6. |
| Local Playwright runs use one worker | On Windows, parallel runs against `next dev` made Next's dynamic-route worker fail to start (exit `0xC0000142`). CI keeps parallel workers. |
| Removed decoration: trash icon on "Remove experience" | The label already says it. |
| One document model (`buildDocument`) for preview, DOCX, PDF and TXT | design.md requires "same CV JSON, look the same". One block list plus one set of point-based template numbers keeps the four outputs aligned. |
| Templates keep body text at 10.5pt and differ only in spacing, heading rule and name size | design.md section 10 says the templates differ only in those three things. |
| Exact line heights (1.25) in DOCX, CSS and PDF | Word's "multiple" line spacing depends on the font's own leading, so it drifts from CSS. Exact spacing matches. |
| PDF embeds Arimo Regular and Bold (OFL 1.1, in `public/fonts` with its licence) | Arial metrics, and it covers Latin Extended, Cyrillic, Greek, Hebrew and Vietnamese, so names like "Łukasz Nguyễn" render and extract correctly. PDF's built-in Helvetica only covers Latin-1. |
| Preview pagination is measured in the browser, not taken from the PDF | It updates instantly while typing. The rules (keep headings and entry titles with the next line, never split a bullet) match the DOCX `keepNext` and the PDF `minPresenceAhead`. Word may still break slightly differently. |
| `meta.paperSize` added, so the store moved to version 2 with a migration | Paper size changes pagination and every export, so it belongs to the document. It defaults to Letter for US-style locales and A4 elsewhere. |
| Export is its own page (`/cvs/[id]/export`), not a dialog | design.md: dialogs only for destructive confirmation and the privacy notice. The page reuses the workspace frame, so the preview stays visible next to the options. |
| Fit-to-width zoom stops at 75%, and the pane scrolls sideways below that | At 50% on a phone, body text is about 7px, which design.md calls unreadable. Users can still zoom to 50% themselves. |
| Removed decoration: hover fill on the export radio rows | The radio, border and fill already mark the selection. |
| DOCX and PDF libraries load only when downloading | Keeps them out of the editor bundle (Phase 8 asks for this anyway). |
| `.npmrc` sets `ignore-scripts=true` | SECURITY.md 4.6. No current dependency needs an install script (checked with `npm query`). |
| GitHub secret scanning: the repository is public, so scanning and push protection are on by default at no cost | Confirm under Settings → Code security. The pre-commit hook and CI gitleaks cover local and CI. |

## Open questions

- Phase 4 needs free accounts that only you can create: Upstash Redis (rate limits across instances) and Cloudflare Turnstile (bot challenge). Both have free tiers. I'll ask for the keys at the start of Phase 4; until then, local development uses the in-memory limiter and Cloudflare's published Turnstile test keys.
