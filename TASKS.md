# TASKS.md: Step-by-step build guide

Work through the phases in order. Finish a phase completely (code, tests, acceptance checks) before starting the next. At the end of each phase: run lint, type-check and tests, commit with a clear message, then print a short summary and **stop for review**.

Always read `design.md` before touching any UI. Keep `PROGRESS.md` updated (done, in progress, decisions, open questions).

`SECURITY.md` is binding for every phase, alongside `design.md`. A phase is not complete until its security acceptance checks below pass.

## Product summary

A web app that creates ATS-friendly CVs. Users either upload an existing CV (PDF/DOCX) or fill in forms (basic information, summary, experience, education, skills, certifications, projects). The core feature: the user pastes a job description, and the app produces a tailored version of their CV for that job, shows every proposed change for approval, and exports DOCX, PDF, or plain text.

## Fixed decisions

- **Stack:** Next.js (App Router) + TypeScript (strict), Tailwind CSS, shadcn/ui, Zod, Zustand (with `persist` to localStorage), React Hook Form.
- **No accounts and no database in v1.** All CV data lives in the browser. Server routes are stateless proxies to the AI provider.
- **Free tooling only:** hosting on Vercel free tier; AI provider via a swappable adapter (default Google Gemini free tier; also support Groq and OpenRouter through the same interface). Provider and key come from environment variables, server-side only.
- **Parsing libraries:** `pdfjs-dist` (PDF text), `mammoth` (DOCX text). OCR is out of scope for v1.
- **Export libraries:** `docx` (DOCX), `@react-pdf/renderer` (PDF), plain string builder (TXT).
- **Testing:** Vitest for unit tests, Playwright for a few end-to-end flows.

## The non-negotiable rule: no fabrication

The AI may only reorder, rephrase, condense, and emphasise facts that already exist in the user's CV. It must never invent employers, titles, dates, skills, tools, numbers, certifications, or achievements. Every design and code decision must support this:

- Prompts state the rule explicitly.
- The model returns structured JSON only.
- A server-side **validation step** compares output against the source CV and flags anything suspicious (new numbers, new proper nouns, new tools or skills not in the source or the user's confirmed list). Flagged items are shown in the Review step with a warning and are not auto-accepted.
- Missing keywords from the job description are listed for the user to confirm; they are only added to the CV if the user marks them as true for them.

---

## Phase 0: Project setup

1. Create the Next.js project (TypeScript, App Router, Tailwind, ESLint, `src/` directory).
2. Install and initialise shadcn/ui; install Zod, Zustand, React Hook Form, `@hookform/resolvers`, `lucide-react`, `dnd-kit` (reordering), Vitest, Playwright.
3. Add `.env.example` with `AI_PROVIDER`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`. Add `.env.local` to `.gitignore`.
4. Create folder structure:
   ```
   src/app/(marketing)/        landing
   src/app/(app)/              app shell routes: cvs, cvs/[id], tailor, settings
   src/app/api/                ai/analyze-job, ai/tailor, ai/parse-cv
   src/components/ui/          restyled shadcn components
   src/components/cv/          editor sections, paper preview, diff view
   src/lib/schema/             Zod schemas and types
   src/lib/ai/                 provider adapters, prompts, validation
   src/lib/parse/              pdf, docx, text-to-structure helpers
   src/lib/export/             docx, pdf, txt builders
   src/lib/match/              keyword extraction and scoring
   src/store/                  Zustand stores
   docs/                       design-plan.md, decisions
   ```
5. Add scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `e2e`.
6. Create `PROGRESS.md` and `docs/`.

**Acceptance:** `npm run dev`, `lint`, `typecheck`, `test` all pass on an empty app.

**Security acceptance (SECURITY.md sections 4.3, 4.6, 4.7):**
- ESLint `react/no-danger` is an error; `no-console` is an error in `src/app/api`, `src/lib/ai` and `src/lib/security`.
- Secret scanning: a pre-commit hook blocks staged secrets and env files; CI runs gitleaks; GitHub secret scanning is on for the repository.
- Lockfile committed; CI installs with `npm ci` and runs `npm audit` and `npm audit signatures`; Dependabot enabled; dependency install scripts disabled (`.npmrc`).
- `.env*` ignored except `.env.example`, checked by a test; no `NEXT_PUBLIC_` variable holds a secret.

## Phase 1: Design plan, tokens, and app shell

1. Invoke the `frontend-design` skill. Follow its two-pass process using `design.md` as the client brief. Write `docs/design-plan.md` (tokens, type, layout, ASCII wireframes) and review it against the hard bans in `design.md` section 2. Note what you changed.
2. Implement tokens in `globals.css` and the Tailwind theme (colour, type scale, radius by role, elevation, spacing). Load Geist and Arimo with `next/font`.
3. Restyle the shadcn components listed in `design.md` section 5.
4. Build the app shell: sidebar, top bar, responsive collapse, route placeholders, light and dark themes.
5. Create a hidden `/design-check` route that renders every component and state (default, hover, focus, disabled, error) for visual review. Remove it or guard it behind `NODE_ENV` before deploy.

**Acceptance:** shell is responsive from 360px to 1440px, keyboard navigable, no gradients anywhere, contrast checks pass.

## Phase 2: CV data model and editor

1. Define Zod schemas and TS types in `src/lib/schema/cv.ts`:
   - `basics` (name, headline, email, phone, location, links[])
   - `summary` (string)
   - `experience[]` (id, company, title, location, start, end, current, bullets[])
   - `education[]` (id, institution, degree, field, start, end, details[])
   - `skills[]` (groups with name and items[])
   - `certifications[]` (id, name, issuer, date)
   - `projects[]` (id, name, description, bullets[], link)
   - `meta` (id, name, createdAt, updatedAt, templateId, targetJob?)
2. Zustand store with persist: create, list, duplicate, rename, delete, update CV. Include migration versioning.
3. My CVs page: table (per `design.md`), "New CV" with two choices: Start from scratch, Upload a CV (upload wired in Phase 6).
4. Editor workspace (`/cvs/[id]`): split layout, section accordions, drag-and-drop reordering for entries and bullets, add/remove entries, autosave with visible "Saved" state, validation messages.
5. Date handling: month/year inputs, "Present" toggle, validation that end is not before start.

**Acceptance:** a user can build a full CV from scratch, reload the page, and find it intact. Schema unit tests cover edge cases (empty sections, current job, long bullets).

## Phase 3: Paper preview, templates, and export

1. Build `<CvPaper />`: renders CV JSON as a white sheet (Letter and A4 toggle) with accurate page breaks and zoom controls. Three templates (Classic, Compact, Spacious) following `design.md` section 10.
2. Export builders from the same JSON: DOCX (`docx`), PDF (`@react-pdf/renderer`, selectable text), TXT. Use real list items, standard headings, Arial.
3. ATS check function (`src/lib/export/atsCheck.ts`) returning pass/warn items: single column, standard headings present, contact details present, no empty sections, consistent date format, reasonable length (1 to 2 pages), no special characters likely to break parsing.
4. Export UI with template picker, file type, ATS check results, Download.

**Acceptance:** exported DOCX opens in Word/LibreOffice and the PDF text is selectable and copy-pasteable in reading order; preview matches the export. Unit tests for the TXT builder and ATS checks.

**Security acceptance (SECURITY.md section 4.4):**
- DOCX, PDF and TXT builders treat all content as data; control characters, zero-width characters and bidirectional overrides are stripped, with a unit test.
- Export files are built in the browser; no CV content is sent to the server to export.

## Phase 4: AI layer

1. Provider adapter interface in `src/lib/ai/provider.ts`: `generateJson<T>({ system, user, schema })`. Implement Gemini first, then Groq and OpenRouter. Use JSON mode or structured output where available; on parse failure, retry once with a repair instruction, then return a typed error.
2. Route handlers (all POST, validate input with Zod, never log CV or job text, return typed errors):
   - `/api/ai/analyze-job`: input job description text; output `{ title, company?, seniority, requiredSkills[], preferredSkills[], responsibilities[], keywords[], tools[], softSkills[] }`.
   - `/api/ai/tailor`: input CV JSON + analyzed job; output tailored CV JSON plus a `changes[]` list (`path`, `before`, `after`, `reason`, `keywordsUsed[]`).
   - `/api/ai/parse-cv`: input raw text; output CV JSON (Phase 6).
3. Prompts in `src/lib/ai/prompts/*.ts` as versioned constants. The tailoring prompt must include: the no-fabrication rule, instructions to preserve facts and dates exactly, mirror job keywords only where truthful, lead with the most relevant experience, keep bullets to one or two lines starting with strong verbs, keep the summary to 3 or 4 sentences, and return JSON matching the supplied schema.
4. Validation (`src/lib/ai/validate.ts`): compare tailored vs source. Flag a change as `suspicious` if it introduces numbers, percentages, currency amounts, capitalised entities, or tool/skill names not found in the source CV or the confirmed skills list. Never change dates, employers, or titles; reject the response if they changed.
5. Basic abuse protection: input size limits (job text 15,000 chars, CV 30,000 chars), per-IP rate limiting (in-memory for local, Upstash Redis free tier optional on Vercel), friendly 429 messages.
6. Mock provider (`AI_PROVIDER=mock`) returning fixture data, used by tests and by the UI during design work.

**Acceptance:** unit tests with the mock provider cover schema validation, the repair retry, and the suspicious-change detector (include a test where the model invents a number and a tool). No API key ever reaches the client bundle.

**Security acceptance (SECURITY.md sections 3, 4 and 5; build these here, not later):**
- Layer B: distributed rate limits with Upstash Redis behind an adapter (in-memory only for local dev); limits as constants in `src/lib/security/limits.ts` (AI 5/min and 30/hour per client key, parse 10/hour, global daily AI cap); client key from the platform IP header plus a signed anonymous cookie; sliding window; one in-flight AI request per client key; 429 with `Retry-After` and a typed body; UI shows the product-voice message with a countdown.
- Layer C: Cloudflare Turnstile (managed or invisible) before the first AI action; server verifies and issues a short-lived signed AI-session cookie; AI routes reject requests without it.
- Layer D: circuit breaker after repeated provider 429/5xx (60 seconds); explicit max output tokens; 30-second timeout; abort on client disconnect; short-lived cache of analyze-job results keyed by a hash of the job text, holding no personal data; provider spending cap documented in `docs/runbook.md`.
- Layer E on every route: POST only, JSON only (415), body size limit before parsing (413), Zod `.strict()` (400), `Origin`/`Sec-Fetch-Site` check (403), generic errors with an error code only.
- Section 4: CSP with per-request nonces and the other security headers from `proxy`/middleware; cookies `HttpOnly`, `Secure`, `SameSite`, short-lived, signed with a rotatable secret; no stack traces or provider details in responses; no server fetch of user-supplied URLs.
- Section 5: inputs wrapped as delimited data, never instructions; no model tools; strict JSON output with one repair retry; task lock (heuristic plus `not_a_cv`/`not_a_job` schema errors); invisible characters stripped before sending; boring system prompt with no secrets.
- Logging: a redacting logger (timestamp, route, status, duration, hashed key, error code only); a test sends a sentinel string to each route and asserts it never appears in logs.

## Phase 5: Tailor flow UI (core feature)

1. Tailor page with the three-step stepper from `design.md`: Job description, Review changes, Export.
2. Job description step: textarea, optional title/company, CV selector, Analyze button, progress list while waiting, extracted requirements shown as grouped tags. Allow the user to edit the extracted keyword list.
3. Deterministic **match score** in `src/lib/match`: normalise text (lowercase, strip punctuation, simple stemming, synonyms map for common terms such as JS/JavaScript, ML/machine learning), compute coverage of required and preferred keywords in the CV, weight required higher. Return score, matched, missing. Show it before and after tailoring.
4. Missing keywords panel: user ticks "I have this" for items that are true; only ticked items may be added by the AI in the tailoring call (pass them as `confirmedExtraSkills`).
5. Review changes step: per-change rows with inline diff, Accept, Edit, Reject, Accept all, suspicious items flagged and never part of "Accept all" until reviewed. Live paper preview with keyword highlights (`--mark`).
6. Result is saved as a **new CV** (duplicate with `targetJob` metadata). The original is never overwritten.
7. Export step reuses Phase 3 export UI.

**Acceptance:** end-to-end test with the mock provider: create CV, paste job, analyze, review, accept some changes, reject some, export. Rejected changes do not appear in the export. Match score is shown before and after.

## Phase 6: Upload and parsing

1. Upload component (drag-and-drop and file picker, PDF and DOCX, 5 MB limit, clear errors).
2. Client-side text extraction with `pdfjs-dist` and `mammoth` so the raw file never leaves the browser; only extracted text is sent to `/api/ai/parse-cv`.
3. Detect likely scanned PDFs (almost no text extracted) and show the exact guidance from `design.md`: upload a text-based file or enter details manually.
4. Parsed result opens in the editor with a banner: "Imported from your file. Check each section." Fields the parser was unsure about are marked for review.
5. Preserve original wording in bullets; the parser structures, it does not rewrite.

**Acceptance:** tests with a few fixture CVs (single-column, two-column, with and without dates). Parsing failures fall back to a manual-entry path with extracted text visible for copy.

**Security acceptance (SECURITY.md section 6):**
- PDF and DOCX only, verified by magic bytes and extension; 5 MB limit; PDF page limit 10; DOCX decompressed-size guard or Web Worker extraction with a 10-second timeout.
- `pdfjs-dist` runs in a worker with `isEvalSupported: false`, no scripting and no external resources; the file object is discarded after extraction.
- Fixtures for a renamed `.exe`, a truncated PDF, an oversized file and a deeply compressed DOCX are rejected with friendly errors.

## Phase 7: Landing page, privacy, and help

1. Landing page following `design.md` section 7. Hero uses the real HTML-built workspace illustration, not an image.
2. Privacy page in plain language: CVs are stored in the browser, text is sent to an AI provider only when the user runs analysis, parsing or tailoring; no accounts; how to delete data (a "Delete all my data" button in Settings that clears local storage).
3. First-use consent dialog before the first AI action explaining what is sent and to whom, with "Don't show again".
4. Help page: how tailoring works, what ATS-friendly means, how to use the review step, FAQ.
5. SEO basics: metadata, Open Graph, sitemap, robots, 404 and error pages in the product voice.

**Acceptance:** Lighthouse accessibility 95+ on landing and app routes; no copy violates the voice rules in `design.md`.

**Security acceptance (SECURITY.md section 2, items 4 to 8):**
- Consent dialog states what is sent, to which provider, and that the provider has its own retention terms; consent stored with a version and re-asked when the provider changes; keyboard operable.
- `docs/privacy-notes.md` documents the provider's retention and training policy; the privacy page mirrors it honestly.
- Settings has "Export all my data" (JSON) and "Delete all my data" (with confirmation), plus the plain-language note that data is stored unencrypted in this browser profile.
- No third-party trackers, analytics, chat widgets or ad scripts.

## Phase 8: QA, hardening, and deploy

1. Playwright flows: scratch CV to export; upload to tailor to export; error states (AI failure, rate limit, bad file).
2. Accessibility pass: axe checks in Playwright, keyboard-only walkthrough, screen reader labels on diff rows.
3. Responsive pass at 360, 768, 1024, 1440. Zoom at 200%.
4. Performance: lazy-load `pdfjs-dist`, `@react-pdf/renderer` and `docx` only when needed; check bundle sizes.
5. Security: confirm keys are server-only, add basic security headers, strip request logging of bodies.
6. README: setup, environment variables, how to switch AI providers, how to run tests, deploy to Vercel.
7. Final design review: compare every screen against `design.md` hard bans; remove one decoration per screen.

**Acceptance:** all tests green, deploy to Vercel preview works with env vars set, README is accurate.

**Security acceptance (SECURITY.md sections 7 and 8):**
- All tests from section 7 exist and pass (rate limits across two simulated instances, request hygiene, Turnstile, daily cap, headers, secrets in build output, log sentinel, injection fixtures, file safety, accessibility of security UI).
- Docs: `docs/architecture.md`, `docs/threat-model.md`, `docs/privacy-notes.md`, `docs/runbook.md`, a SECURITY section in the README, and `/.well-known/security.txt`.
- Final `npm audit`, and a manual review of every response header and cookie on the deployed preview.

---

## Later (do not build now)

Accounts and cloud sync (Supabase), cover letter generator, LinkedIn import, more templates, paid credits, multi-language CVs, OCR for scanned PDFs.
