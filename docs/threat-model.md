# Threat model

Expands the table in `SECURITY.md` section 1 with what is built and what risk is left. TailorCV holds personal data (names, contact details, work history), but only in the person's browser; the server is a stateless AI proxy.

## Assets

- **CV and job text** in the browser (localStorage) and in transit to the AI provider.
- **AI provider quota** (Groq free plan) and the Upstash and Turnstile free plans.
- **Secrets:** provider key, `SESSION_SECRET`, `TURNSTILE_SECRET_KEY`, Upstash token.

## Threats, mitigations and residual risk

| Threat | Mitigations in place | Tested by | Residual risk |
|---|---|---|---|
| **Cost and quota exhaustion**: a script hammers `/api/ai/*` | Turnstile before an AI session cookie (30 min, signed, `SameSite=Strict`); sliding-window limits on IP and session in Upstash (5/min, 30/h AI; 10/h parse); one in-flight request per client; global daily cap; circuit breaker; analyze cache by hash; provider free plan with no billing | `routes.test.ts` (rate limits, two instances, lock, daily cap, breaker, cache); `security.spec.ts` | A determined attacker solving Turnstile on many IPs can still use up the daily cap, which turns AI off for everyone until midnight UTC. Editing and export keep working. Response: runbook "abuse spike". |
| **Denial of service**: huge or slow requests | Body size checked before parsing (413); strict Zod schemas and character limits; 30 s provider timeout, abort on disconnect; `maxDuration` 45 s; Vercel's platform protection | `routes.test.ts` (hygiene, timeout) | Volumetric attacks on pages rely on Vercel's free-tier protection; Attack Challenge Mode is manual. |
| **Data theft from the browser**: XSS reads localStorage | Nonce-based CSP with `'strict-dynamic'`, no inline script, `object-src 'none'`, `frame-ancestors 'none'`; no `dangerouslySetInnerHTML` (lint error); CV and AI text rendered as text nodes; no third-party scripts except Turnstile | `csp.test.ts`, `security.spec.ts` (headers, nonce on every script, no CSP violations) | `'wasm-unsafe-eval'` is allowed for the PDF exporter. A malicious browser extension or someone with access to the browser profile can read the data; Settings says so and offers "Delete all my data". |
| **Data leakage via the server** | No body logging; logger accepts only route, status, duration, hashed key, error code, provider; `no-console` lint in API, AI and security code; generic error bodies; `Cache-Control: no-store` on API responses; analyze cache keyed by hash and holds no personal data | `routes.test.ts` (log sentinel on every route) | Vercel's own request logs keep IP and URL (no bodies) under Vercel's terms. |
| **Leakage via the AI provider** | Explicit, versioned consent per provider; contact details and links never sent (`cvForModel`); Groq doesn't train on API data and Zero Data Retention is on | `ai.test.ts` (no contact details), `privacy.spec.ts` (consent) | Relies on Groq honouring its terms. If ZDR is turned off, the privacy wording must change the same day (`docs/privacy-notes.md`). |
| **Secret exposure** | Server-only env vars; only the Turnstile site key is public; client bundle scanned for key patterns and local secret values (`check:secrets`); gitleaks in CI; pre-commit secret scan; `.env*` ignored | `security.test.ts`, CI `check:secrets` and gitleaks | Keys pasted into chats or tickets: rotate them (runbook). |
| **Prompt injection** | Inputs wrapped in delimited data sections with tags neutralised; hidden characters stripped; system prompts hold no secrets; task lock refuses non-CV and non-job text; JSON output validated with one repair retry; the server computes "before" values; changes to facts (titles, dates, employers) reject the whole response; new numbers, names, job terms and seniority words are flagged; the model has no tools | `ai.test.ts` (injection fixtures for job and CV text, task lock, flags) | A clever rewrite could still be misleading in ways the heuristics miss. The person reviews every change before it's saved, and flagged changes are never bulk-accepted. |
| **Malicious files** | Parsed in the browser in a Web Worker with a 10 s timeout; magic bytes and extension must agree; 5 MB and 10-page limits; DOCX entry sizes read from the ZIP central directory before extraction (zip-bomb guard); the File object is discarded after reading | `parse.test.ts`, `import.spec.ts` (renamed `.exe`, truncated PDF, oversized file, zip bomb) | A pdf.js or mammoth vulnerability would run inside the person's own browser worker, and the CSP still applies. Keep both up to date (Dependabot). |
| **Supply chain** | Lockfile and `npm ci`; `npm audit` and `npm audit signatures` in CI; install scripts disabled (`.npmrc`); Dependabot; small dependency set | CI | A compromised package published before the audit database knows about it. |
| **App used as a free LLM proxy** | Strict input schemas, task-specific prompts, task lock, strict output schemas, rate limits. The cover letter route takes only a CV and a job analysis, never free text, and shares the same limits and daily cap | `routes.test.ts`, `ai.test.ts` | Someone could still get job-analysis output for arbitrary job posts within the rate limits. That is the product's intended use. |
| **CSRF on cookie-authenticated routes** | `Origin` / `Sec-Fetch-Site` must match; session cookie is `SameSite=Strict`, `Path=/api`; no CORS | `routes.test.ts` (403) | None known. |
| **SSRF** | The server never fetches user-supplied URLs | None needed: there's no URL input | Revisit if "paste a job link" is ever added (SECURITY.md 4.8). |

## Out of scope for v1

Accounts, server-side storage, payments and analytics don't exist, so their threats don't apply. Adding any of them needs this document updated first.
