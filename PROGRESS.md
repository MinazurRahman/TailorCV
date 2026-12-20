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

- **Phase 4: AI layer and SECURITY.md layers B–E and section 5.**
  - **Provider adapter:** `src/lib/ai/provider.ts` (`generateJson` with one repair retry and typed errors), with Gemini, Groq, OpenRouter and mock adapters.
  - **Prompts:** versioned. Inputs are wrapped as delimited data, and the tailor prompt sends no contact details.
  - **Routes:** `/api/ai/analyze-job`, `/api/ai/tailor`, `/api/ai/parse-cv` and `/api/session` (Turnstile → signed AI-session cookie).
  - **No-fabrication review:** `src/lib/ai/validate.ts` flags new numbers, names, tools and skills, and rejects any change to titles, employers or dates.
  - **Protections:** Upstash sliding-window limits on IP and session, a one-in-flight lock, a global daily cap, a circuit breaker, and a hashed analyze-job cache. Request hygiene returns 415, 413, 400 or 403. There's a kill switch, a redacting logger, and a nonce-based CSP plus security headers.
  - **Docs:** `docs/runbook.md` and `docs/architecture.md`.
  - **Checked against real services:**
    - Cloudflare Turnstile → cookie (HttpOnly, SameSite=Strict, Path=/api) → 5 × 200 then 429 with `Retry-After`, counted in Upstash.
    - Upstash keys are hashed.
    - A production build runs with zero console or CSP errors, including PDF/DOCX export.
  - **Not done:** a real AI provider call, blocked by the open question below.

- **Phase 5: Tailor flow.**
  - **Steps:** `/tailor` has a three-step stepper (Job description, Review changes, Export), with the match panel and a keyword-highlighted paper preview beside every step.
  - **Job step:** pick a CV, paste the job, analyze, and edit the required and preferred skills. Missing keywords can be ticked "I have this"; only those are sent as `confirmedExtraSkills`.
  - **Match score:** deterministic, in `src/lib/match/score.ts` (normalisation, light stemming, synonyms such as JS/JavaScript and ML, required skills weighted ×2), shown before and after.
  - **Review step:** a word-level diff (struck-through removals, underlined additions, both announced to screen readers). Accept, Edit, Reject and Undo per change; Accept all skips flagged changes; the preview updates live.
  - **Saving:** the result is saved as a **new** CV with `targetJob` (title, company, match, source id). The original is never changed, and My CVs shows the score.
  - **AI calls:** the bot check appears only when the server asks for it, and a 429 shows a live countdown and disables the button.
  - **Tests:** e2e covers the full flow (accept, edit, reject; rejected and unreviewed changes absent from the export; original intact; score rises) and the rate-limit countdown.

- **AI provider: Groq (2026-12-19).**
  - **Setup:** `AI_PROVIDER=groq`, with the key in `.env.local` (git-ignored). The default model is now `openai/gpt-oss-120b`; `llama-3.3-70b-versatile` no longer exists on Groq.
  - **Verified end to end:** real Turnstile, Upstash limits and Groq. Analysis takes about 3 s, and so do the suggestions.
  - **Testing with real output found two gaps in the no-fabrication check, both fixed with regression tests:**
    1. A job term in another form ("a design system" for "design systems") wasn't flagged. Job terms are now matched after normalisation.
    2. Rewrites that raised involvement or seniority ("Worked on" → "Led", "Senior-level") weren't flagged. The validator now flags responsibility and seniority words the original didn't use, and the tailor prompt (v2) forbids raising involvement or adding unstated results.

- **Phase 6: Upload and parsing.**
  - **Page:** `/cvs/import` (New CV → Upload a CV) has a drop zone and a file picker.
  - **Checks before reading:** `src/lib/parse/file-check.ts` checks extension and magic bytes, the 5 MB limit and the 10-page PDF limit. For DOCX, it reads the ZIP central directory and refuses zip bombs before mammoth decompresses anything.
  - **Extraction:** happens in a Web Worker (`extract.worker.ts`) that is terminated after 10 seconds. pdf.js runs inside it with fonts, CMaps, XFA, streaming and WebAssembly off. PDF text is ordered by layout, so two-column CVs come out one column at a time instead of interleaved.
  - **Scanned files:** a scanned PDF gets design.md's exact guidance.
  - **What leaves the browser:** only extracted text goes to `/api/ai/parse-cv`; the File object is dropped after reading.
  - **Parse route:** folds skills returned as empty groups into one group (seen with Groq), and lists any summary or bullet that doesn't match the file word for word.
  - **Editor:** shows "Imported from your file. Check each section." with the items to check first.
  - **Fallbacks:** on every failure, the person can choose another file or enter details manually, with the extracted text visible and copyable.
  - **Tests:**
    - **Unit, fixtures:** single-column, two-column, with and without dates, scanned.
    - **Unit, refused:** a renamed `.exe`, a truncated PDF, an oversized file, a zip bomb, an 11-page PDF.
    - **e2e:** success, the scanned file, not-a-CV text, and every hostile file (with zero AI calls). The file-safety e2e tests also pass against the production build under the strict CSP.
  - **Real Groq results:** the two-column PDF and the DOCX parsed word for word, with correct dates and "Present".

- **Phase 7: Landing, privacy, consent, help, SEO.**
  - **Landing page:** hero with an HTML-built still of the review screen, How it works (3 steps), the ATS and truthfulness promise, privacy summary, FAQ, footer. No stats, logos or testimonials.
  - **`/privacy`:** plain language, written from `docs/privacy-notes.md`.
  - **Provider terms:** checked on the providers' own pages (2026-12-19), with quotes and links in the notes.
  - **Consent:** a dialog before the first AI action states what is sent, to whom, and the provider's own terms. It's stored per version and provider; "Don't show again" uses localStorage, otherwise the session. It's keyboard operable, and declining sends nothing.
  - **Settings:** "Export all my data" (JSON), "Delete all my data" (confirm dialog; removes every `tailorcv:` key), "Ask before using AI again", and the unencrypted-data warning.
  - **`/help`:** how tailoring works, what ATS-friendly means, reviewing changes, FAQ.
  - **SEO and errors:** metadata, Open Graph plus a generated OG image, `sitemap.xml`, `robots.txt`, a 404, and error pages in the product voice.
  - **OpenRouter:** now requests `data_collection: "deny"`.
  - **Lighthouse accessibility:** 100 on `/`, `/privacy`, `/cvs`, `/tailor`, `/settings`, `/help` and `/cvs/import` (production build).

- **Phase 8: QA and hardening (deploy pending).**
  - **Axe (WCAG 2.2 AA):** `e2e/a11y.spec.ts` scans every route at 1440 and 390, plus the open consent dialog. The tailor flow also scans the review screen. No violations.
  - **Responsive:** no horizontal scroll at 360, 640 (200% zoom of a 1280 window), 768 and 1024 on every route, with a real CV loaded. Screenshots were reviewed at 768, 1024 and 200%.
  - **Fixed:** at 1024 the preview paper was cut off on the left, out of scroll reach. It now uses safe centring (`items-center-safe`), and the width test checks for it.
  - **Injection fixtures:** now cover CV text too, for upload and tailoring, as well as job text. The parse prompt is included in the no-secrets check.
  - **Performance:** first visit loads about 550 KB of JS (uncompressed) shared by every page: React and the Next runtime. react-pdf, pdf.js, docx and mammoth load only when exporting or importing.
  - **Docs:** `docs/threat-model.md` (mitigations, tests, residual risk); `/.well-known/security.txt` (contact is GitHub private vulnerability reporting); a README section for env vars, provider switching, Vercel deploy and security; a deploy checklist in the runbook.
  - **Groq ZDR:** the wording now says Groq keeps nothing, which depends on "Inference APIs ZDR" being on.
  - **Checks:** `npm audit` (0), `npm audit signatures` (193 verified), lint, typecheck, 192 unit tests, e2e 55 dev and 53 prod, `check:secrets` clean.

- **Landing page v2 and logo (requested after Phase 8):**
  - **Logo:** a white sheet with a highlighted line on a blue tile, used in the site header, the app shell and the browser tab (`src/app/icon.svg`).
  - **Landing:** the hero shows the whole flow in one still (requirements, match score, marked paper, a change to decide on). Each How it works step has a still of its real UI. New sections: "When it helps" (four real situations) and a closing call to action. Each promise has its evidence: the plain text a tracking system reads, and a flagged change.
  - Plan and review: `docs/design-plan.md`.

- **Links and Profile templates (requested after Phase 8):**
  - The email, profile links and project links are clickable in the preview, DOCX and PDF, showing the address itself. Only http(s) and mailto become links.
  - Projects have a Live link and a Code link.
  - An optional photo is cropped to a 320 px square and re-encoded in the browser (no EXIF or GPS). It's stored with the CV, never sent to the server, and shown only by the new **Profile** and **Profile compact** templates. The ATS check warns when it's shown.
  - Tests:
    - `safeHref` refuses `javascript:`, `data:` and `file:` addresses.
    - DOCX and PDF read back with real hyperlinks and the image.
    - In the browser: a photo plus the Profile template, and a project code link on the paper.
    - The tailor request never contains the photo.

- **Landing page v3 (requested: "bland, too much text"):**
  - About half the words.
  - Hero: a 56 px display headline and a layered desk still (CV paper behind a job card with match score, plus a change row).
  - Interactive How it works tabs; icon rows for When it helps and Privacy; an ink band for the two promises.
  - FAQ in an accordion and a closing call-to-action band. No gradients or entrance animations.
  - Plan and review: `docs/design-plan.md`.

- **Bullet coach, Applications board, cover letters (requested after Phase 8):**
  - **Bullet coach** (`src/lib/coach.ts`): rules only, no AI.
    - Flags weak openings, "I/my/we", filler words, length, repeated opening verbs, and bullets with no number.
    - Tips sit under each Experience and Project bullet. Gentle ones show under the bullet last edited. They're never hidden on blur, because the layout shift made clicks miss (caught by e2e).
    - It never suggests a bigger verb.
  - **Applications** (`/applications`): every tailored CV is a card in Not applied yet, Applied, Interview, Offer or Closed.
    - The status changes with a select, so it works from the keyboard and on phones.
    - Details: applied date, job post link (safe links only), notes. Stored as `meta.application`.
  - **Cover letters** (`/cvs/[id]/cover-letter`, `/api/ai/cover-letter`):
    - The same security pipeline as tailoring.
    - The model gets the CV without contact details and the job analysis, which tailored CVs now store (`meta.targetJob.analysis`).
    - Every paragraph runs through the invented-fact check (`letterFlags`), on the server and live as the person edits.
    - The greeting, sign-off and name are added in the browser. Downloads in DOCX, PDF and TXT in the CV's template.
  - Re-saving a tailored CV keeps its application and cover letter. A new tailored copy never inherits the source's.

- **Dark mode toggle:**
  - A sun/moon button in the site header, the app sidebar ("Dark mode" / "Light mode") and the mobile header.
  - With no saved choice the device setting decides. The choice is saved as `tailorcv:theme`.
  - A constant inline script with the request's CSP nonce sets `data-theme` before the first paint, so there's no white flash.
  - The dark tokens moved from the media query to `:root[data-theme="dark"]`; Tailwind's `dark:` variant follows the same attribute.
  - Also fixed: the landing page's promise band no longer turns into a light slab in dark mode.

## Current phase

Phase 8: deployed to https://tailorcv-tau.vercel.app (Vercel project `tailorcv`, deploys on push to `main`). Live checks passed: every route returns 200; CSP with a nonce, HSTS (preload), nosniff, Referrer-Policy, Permissions-Policy, COOP and X-Frame-Options are on every page; API responses are `no-store`; AI routes refuse requests without a session (401); a bad Turnstile token gets 403 and no cookie; `security.txt` is served; creating, editing and exporting a CV works with no console or CSP errors.

**Blocked:** the AI features on the live site need `tailorcv-tau.vercel.app` added to the Turnstile widget's hostnames. The Cloudflare connection needs signing in again before that can be done here. After that, the session cookie's flags get checked on the live site.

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
| Cache Components turned off; every page renders per request | SECURITY.md 4.1 requires per-request CSP nonces. The Next 16 docs state that Partial Prerendering can't carry a nonce. The app is client-rendered, so the cost is small. |
| CSP adds `'wasm-unsafe-eval'` and `connect-src data:` site-wide | The PDF engine (`@react-pdf/renderer`) is WebAssembly loaded from a `data:` URL. `'wasm-unsafe-eval'` allows WebAssembly only, never JavaScript eval, and `data:` can't send data anywhere. Route-scoping failed because a document keeps its CSP across client-side navigation. |
| CSP allows Sonner's injected CSS by hash, plus the empty-string hash | Sonner has no nonce option. A unit test recomputes the hash from the installed version, so an upgrade that changes the CSS fails loudly. |
| Limits fail closed when Redis is slow or down | The SDK's default lets requests through on timeout. For cost protection we return a friendly 503 instead, and production refuses to run AI routes without Redis. |
| The model proposes changes by path; the server computes "before" and builds the tailored CV | The model never returns a whole CV, so it has no way to quietly alter a fact. Paths use entry ids, so changes still apply after reordering. Any change aimed at a title, employer, date or contact field rejects the whole response. |
| Contact details are never sent to the AI | Data minimisation: tailoring doesn't need them. |
| AI-session cookie: `Path=/api`, `SameSite=Strict`, 30 minutes, HMAC-signed, rotatable via `SESSION_SECRET_PREVIOUS` | SECURITY.md 3C and 4.5. It also carries the anonymous id used as the second rate-limit key. |
| Turnstile in managed mode with `interaction-only` appearance | Most people never see it. When Cloudflare needs a click, the widget appears in place and is keyboard operable. |
| Rate-limit keys are HMAC hashes; IP comes from Vercel's `x-real-ip` | Redis never holds raw IPs or session ids. Off Vercel, all requests share one key. |
| Phase 4 builds the server side and reusable client pieces (`TurnstileCheck`, `postJson`) | No AI screen exists yet. Phase 5 wires them in, including the 429 countdown UI. |
| E2E can run against a production build (`E2E_PROD=1`), and CI does | Dev tooling injects un-nonced styles and scripts, so CSP correctness is only meaningful in production. |
| The tailoring session is saved in this browser (`tailorcv:tailor`) | A reload shouldn't throw away a job analysis or a set of suggestions, since each costs an AI call. It holds the job text and decisions, never sent anywhere except to the AI routes. |
| Saving again from the review step updates the same tailored CV | Avoids a pile of near-identical copies when someone changes a decision after saving. |
| Edited suggestions are trusted as the user's own words and not re-flagged | The person is the author of their CV; flags exist to catch the model adding facts. |
| The mock may add only skills the user confirmed, into the first skill group | Mirrors the real rule, and lets the e2e test prove the score rises only from confirmed facts. |
| "Analyzing" (US spelling) in the progress list | design.md uses both "Analyze job description" and "Analysing the job". I matched the button's spelling so one flow uses one spelling. |
| Tailor e2e runs against the dev server; production-build e2e skips it | Production refuses AI routes without Redis, and CI has no Redis. The dev run uses the in-memory limiter, the mock AI and Turnstile test keys, so no real services are touched. |
| Removed decoration: connector lines between stepper steps | The numbers and order already show the sequence. |
| Groq default model `openai/gpt-oss-120b` (overridable with `GROQ_MODEL`) | The strongest general model available to the key, with JSON mode and a 131k context. Free tier. |
| No-fabrication matching uses the same normalisation as the match score | One definition of "the same term" across scoring and flagging. |
| pdf.js v6 has no `isEvalSupported` option | pdf.js removed its eval code paths (checked: no `eval` or `new Function` in the build), and the production CSP blocks eval anyway, so SECURITY.md 6's intent holds twice over. |
| pdf.js runs as a "fake worker" inside our own extraction worker | One worker to terminate on timeout; nothing else is spawned. |
| Extraction worker replies are checked for shape | Turbopack's worker bootstrap posts its own messages; the first version treated one as the result and failed silently. |
| Fixtures are generated by `scripts/make-fixtures.mjs` and committed (2–10 KB each); hostile files are built in the tests | No executables, bombs or 6 MB files in the repo. |
| An imported CV keeps a `meta.imported` note until "I've checked it" | The review prompt survives reloads, and the field is optional, so no migration is needed. |
| Parse prompt v2 states the skills shape | Groq returned each skill as an empty group; the server also repairs that shape. |
| PDF and DOCX libraries load only inside the extraction worker | They're never in the main bundle (Phase 8 asks for this). |
| Consent is checked in the shared AI-call hook | Every AI action (analyze, suggest, import) passes through one place, so none can skip it. |
| Gemini's unpaid tier is documented as unsuitable | Google's terms allow human review and product use, and say not to send personal information. |
| Privacy copy states Groq's 30-day abuse-log retention | SECURITY.md 2.5: never claim more privacy than the provider gives. The wording becomes stronger once Zero Data Retention is on. |
| Help lives in the app shell; Privacy is a public page | The sidebar links to Help; Privacy is linked from the landing page, the footer, the consent dialog and Settings. |
| Landing illustration shows a faithful rewrite | The first draft showed the AI adding an outcome, which is exactly what the product forbids. |
| Removed decoration: the frame around the hero illustration | A box around boxes. |
| Deploy on Vercel, not Cloudflare | Cloudflare Pages only serves static exports. Workers' free plan allows 10 ms of CPU per request, and every page renders per request for the CSP nonce. |
| GitHub secret scanning: the repository is public, so scanning and push protection are on by default at no cost | Confirm under Settings → Code security. The pre-commit hook and CI gitleaks cover local and CI. |

## Open questions

- **Groq Zero Data Retention:** "Inference APIs ZDR" must be on (Groq console → Settings → Data Controls). The consent and privacy wording now relies on it.
- **Security contact:** `security.txt` points to GitHub private vulnerability reporting. Enable it under repo Settings → Code security → Private vulnerability reporting, or give an email address to use instead.
- The Groq and Gemini keys were pasted into chat. Consider rotating both in their consoles and updating `.env.local` (see `docs/runbook.md`).
- Known limit of the heuristics: subtle verb upgrades that aren't on the responsibility list (for example "helped with" → "conducted") aren't flagged. Every change still needs the person's explicit decision, and the review screen says so.
- The Turnstile widget allows `localhost` only. Add `tailorcv-tau.vercel.app` (Cloudflare → Turnstile → TailorCV → Hostnames).
