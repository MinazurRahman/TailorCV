<div align="center">

<img src="src/app/icon.svg" width="64" height="64" alt="TailorCV logo" />

# TailorCV

**Tailor your CV to each job without rewriting it by hand.**

Paste a job description. TailorCV suggests changes using only what's already in your CV, and you decide on each one.
Then download an ATS-friendly DOCX, PDF or plain-text file.

[**Try it live →**](https://tailorcv-tau.vercel.app)

[![CI](https://github.com/MinazurRahman/TailorCV/actions/workflows/ci.yml/badge.svg)](https://github.com/MinazurRahman/TailorCV/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Deployed on Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel)

<img src="docs/screenshots/landing.png" alt="TailorCV landing page" width="900" />

</div>

---

## Why

Every job post asks for the same experience in different words. Tailoring a CV by hand for each application takes time, and the faster you go, the more tempting it is to overstate. TailorCV does the rewording and keeps you honest: **it only rephrases, reorders and emphasises what your CV already says**, and you approve every change.

> [!NOTE]
> This is an MVP. It started as a personal tool, built with AI-assisted development, and is now open for anyone to use. Feedback and ideas are very welcome: open an issue or reach out on [LinkedIn](https://www.linkedin.com/in/minazur-rahman-290131239/).

## Features

| | |
|---|---|
| **Job analysis and match score** | Picks out the job's required and preferred skills, shows which your CV covers, and marks matches on the CV like a highlighter. |
| **Reviewed suggestions** | Before/after diff for every change. Accept, edit or reject one at a time; accepted changes are shaded on the live preview. |
| **No-fabrication checks** | Any suggestion that adds a number, a name, a tool, a job skill or a bigger role than your CV states is flagged and never bulk-accepted. Changes to titles, employers or dates reject the whole response. |
| **Cover letters** | Written from your CV for the job you tailored to, with the same check on every sentence. Your name and contact details are added in the browser, never sent to the AI. |
| **Bullet coach** | Rule-based tips as you type: weak openings ("Responsible for…"), "I/my", filler words, length, repeated verbs, missing numbers. No AI, no cost. |
| **Applications board** | Track each tailored CV from *Not applied yet* to *Applied*, *Interview*, *Offer* or *Closed*, with dates, notes and the job link. |
| **Import** | Upload a PDF or DOCX; it's read in your browser and sorted into sections. Two-column layouts are read column by column. |
| **ATS-friendly export** | DOCX, PDF and TXT from one document model: single column, standard headings, real bullets, Arial. Clickable links. An ATS check flags common problems. |
| **Five templates** | Classic, Compact, Spacious, plus two opt-in Profile templates with a photo. A4 or US Letter. |

<table>
  <tr>
    <td><img src="docs/screenshots/job-analysis.png" alt="Job analysis with matched and missing keywords" /></td>
    <td><img src="docs/screenshots/review-changes.png" alt="Reviewing suggested changes side by side" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Match score and highlighted keywords</sub></td>
    <td align="center"><sub>Review every change before it's saved</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/cover-letter.png" alt="Cover letter with an unsupported claim flagged" /></td>
    <td><img src="docs/screenshots/applications.png" alt="Applications board" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Cover letters with unsupported claims flagged</sub></td>
    <td align="center"><sub>Track every application</sub></td>
  </tr>
</table>

## Privacy and security

Privacy is the default, not a setting.

- **Your CVs never leave your browser to be stored.** They live in `localStorage`. There are no accounts, no database and no analytics.
- **Files are parsed in the browser**, in a Web Worker with size, page and zip-bomb limits. Only the extracted text is sent, and only when you ask for an AI action and have agreed to it.
- **The AI gets the minimum.** Names, contact details, links and photos are stripped before any request reaches the model. The current provider (Groq) has zero data retention enabled.
- **Abuse protection on every AI route:** Cloudflare Turnstile, a signed short-lived session cookie, distributed rate limits (Upstash Redis), one request in flight per client, a global daily cap and a circuit breaker.
- **Request hygiene:** JSON only, size limits before parsing, strict schemas that reject unknown fields, and same-origin checks.
- **Prompt-injection defences:** user text is wrapped as data, hidden characters are stripped, a task lock refuses anything that isn't a CV or job post, and every model output is schema-validated.
- **Web hardening:** a per-request nonce CSP with `strict-dynamic`, HSTS, COOP, a locked-down Permissions-Policy and no `dangerouslySetInnerHTML`.
- **Nothing sensitive is logged.** A test sends a sentinel string through every route and checks it never appears in logs.
- **You stay in control:** export everything as JSON or delete it all from Settings.

Details: [`SECURITY.md`](SECURITY.md) · [`docs/threat-model.md`](docs/threat-model.md) · [`docs/privacy-notes.md`](docs/privacy-notes.md) · [`docs/architecture.md`](docs/architecture.md)

## Tech stack

| Area | Tools |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack, `proxy.ts`), [React 19](https://react.dev), TypeScript (strict) |
| UI | [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com), [lucide](https://lucide.dev) icons, [Sonner](https://sonner.emilkowal.ski) toasts, Geist and Arimo fonts |
| State and data | [Zustand](https://zustand.docs.pmnd.rs) with `localStorage` persistence, [Zod 4](https://zod.dev) schemas, React Hook Form |
| Editor | [dnd-kit](https://dndkit.com) for keyboard-accessible reordering |
| Documents | [docx](https://docx.js.org) (Word), [@react-pdf/renderer](https://react-pdf.org) (PDF), [pdf.js](https://mozilla.github.io/pdf.js/) and [mammoth](https://github.com/mwilliamson/mammoth.js) (import) |
| AI | [Groq](https://groq.com) (`openai/gpt-oss-120b`) through a provider layer that also supports Gemini, OpenRouter and an offline mock |
| Security | [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/), [Upstash Redis](https://upstash.com) + [@upstash/ratelimit](https://github.com/upstash/ratelimit-js) |
| Testing | [Vitest](https://vitest.dev) (unit), [Playwright](https://playwright.dev) (end-to-end, desktop and mobile), [axe-core](https://github.com/dequelabs/axe-core) (WCAG 2.2 AA) |
| Tooling and CI | ESLint, GitHub Actions, Dependabot, gitleaks, `npm audit` and signature checks, a custom client-bundle secret scan |
| Hosting | [Vercel](https://vercel.com) |

Everything runs on free tiers.

## Getting started

**Prerequisites:** Node.js 20 or later (CI uses Node 24).

```bash
git clone https://github.com/MinazurRahman/TailorCV.git
cd TailorCV
npm ci                       # installs exactly what package-lock.json records
npm run hooks                # enables the pre-commit secret check
cp .env.example .env.local   # AI_PROVIDER=mock works with no API key
npm run dev                  # http://localhost:3000
```

With `AI_PROVIDER=mock` the whole app works offline with built-in sample answers, so no account or key is needed to try it.

### Environment variables

| Variable | When | Purpose |
|---|---|---|
| `AI_PROVIDER` | always | `groq`, `gemini`, `openrouter` or `mock` |
| `GROQ_API_KEY` / `GEMINI_API_KEY` / `OPENROUTER_API_KEY` | for the chosen provider | Server-only API key |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | production | Rate limits, daily cap, circuit breaker, cache. Memory is used locally. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | production | Bot check. Cloudflare's test keys are used locally. |
| `SESSION_SECRET` (+ `SESSION_SECRET_PREVIOUS` when rotating) | production | Signs the AI session cookie (32+ random characters) |
| `AI_DISABLED` | optional | `1` turns every AI route off with a friendly message |

Without Upstash, Turnstile or the session secret, production AI routes **fail closed**; editing and exporting keep working. See [`.env.example`](.env.example).

### Switching AI provider

Set `AI_PROVIDER` and that provider's key. Read the provider's data terms in [`docs/privacy-notes.md`](docs/privacy-notes.md) first, and update [`src/lib/ai/providers-info.ts`](src/lib/ai/providers-info.ts), which the consent dialog and privacy page display. Consent is stored per provider, so users are asked again after a switch.

## Testing

```bash
npm run lint
npm run typecheck
npm test                                      # Vitest unit and route tests
npx playwright install chromium && npm run e2e
E2E_PROD=1 npm run e2e                        # against a production build with the real CSP
npm run build && npm run check:secrets        # the client bundle must contain no secrets
```

The suites cover the no-fabrication checks, prompt-injection fixtures, rate limits across two simulated instances, request hygiene, hostile files (renamed executables, truncated PDFs, zip bombs), CSP and headers, log hygiene, real DOCX and PDF output read back as text, keyboard flows, and axe scans of every screen.

## Deployment

The live app runs on Vercel and deploys on every push to `main`:

1. Import the repo in Vercel (Next.js defaults).
2. Add the production environment variables. Generate a session secret with `openssl rand -base64 48`.
3. Add the domain to the Turnstile widget's hostnames in Cloudflare.

The full checklist, secret rotation and abuse-response steps are in [`docs/runbook.md`](docs/runbook.md).

## Project structure

```
src/
  app/              routes: (marketing) pages, (app) workspace, api/ai/* and api/session
  components/       editor, preview paper, tailor flow, cover letter, applications board, ui
  lib/
    ai/             providers, prompts, schemas, no-fabrication checks, task lock
    export/         one document model → paper preview, DOCX, PDF, TXT
    parse/          in-browser PDF and DOCX extraction (Web Worker)
    security/       rate limits, Turnstile session, request hygiene, redacting logger
    schema/         CV and job schemas (Zod)
  store/            Zustand stores persisted to localStorage
e2e/                Playwright specs
docs/               architecture, threat model, privacy notes, runbook, design plan
```

## Contributing and feedback

This is an early MVP, and suggestions are genuinely useful. Please [open an issue](https://github.com/MinazurRahman/TailorCV/issues) for bugs or ideas.

To report a security problem, use [private vulnerability reporting](https://github.com/MinazurRahman/TailorCV/security/advisories/new) instead of a public issue (also listed in [`/.well-known/security.txt`](public/.well-known/security.txt)).

## Author

**Minazur Rahman Minhaz**
[LinkedIn](https://www.linkedin.com/in/minazur-rahman-290131239/) · [minhazur077@gmail.com](mailto:minhazur077@gmail.com)
