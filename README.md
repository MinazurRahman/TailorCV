# TailorCV

Tailor a CV to a job description, review every suggested change, and export an ATS-friendly DOCX, PDF or plain-text file. CV data stays in the browser.

## Run it

```bash
npm ci                       # installs exactly what package-lock.json records
npm run hooks                # enables the pre-commit secret check (once per clone)
cp .env.example .env.local   # AI_PROVIDER=mock needs no key
npm run dev                  # http://localhost:3000
```

## Checks

```bash
npm run lint
npm run typecheck
npm test                     # Vitest unit tests
npx playwright install chromium && npm run e2e
npm run build && npm run check:secrets   # the client bundle must contain no keys
```

`E2E_PROD=1 npm run e2e` runs the browser tests against a production build with the real CSP. The e2e suite includes axe (WCAG 2.2 AA) scans of every screen.

`/design-check` (dev only) renders every component and state for visual review.

## Environment variables

`.env.example` documents each one. In short:

| Variable | Needed | Purpose |
|---|---|---|
| `AI_PROVIDER` | always | `groq` (current), `gemini`, `openrouter`, or `mock` (no key, fixture data) |
| `GROQ_API_KEY` / `GEMINI_API_KEY` / `OPENROUTER_API_KEY` | for the chosen provider | Server-only API key |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | production | Rate limits, daily cap, circuit breaker, cache. Empty locally uses memory. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | production | Bot check. Empty locally uses Cloudflare's test keys. |
| `SESSION_SECRET` (and `SESSION_SECRET_PREVIOUS` while rotating) | production | Signs the AI-session cookie, 32+ random characters |
| `AI_DISABLED` | optional | `1` switches every AI route off with a friendly message |

## Switch AI provider

Set `AI_PROVIDER` and that provider's key, then redeploy. Before switching, read the provider's data terms in `docs/privacy-notes.md` and update `src/lib/ai/providers-info.ts`, which the consent dialog and privacy page show. Consent is stored per provider, so everyone is asked again after a switch. Groq needs Zero Data Retention turned on (Settings → Data Controls → Inference APIs ZDR) for the current wording to be true. Gemini's free tier may use the text for training, so don't use it for real CVs.

## Deploy to Vercel

1. Import the GitHub repo in Vercel (framework: Next.js, defaults are fine).
2. Add the production environment variables above in Project → Settings → Environment Variables. Generate `SESSION_SECRET` with `openssl rand -base64 48`.
3. Add the Vercel domain to the Turnstile widget's hostnames in Cloudflare.
4. Deploy, then check the response headers and the AI-session cookie on the live site (`docs/runbook.md`).

Without Upstash, Turnstile or the session secret, production AI routes fail closed with a friendly message; editing and export still work.

## Security

`SECURITY.md` lists the security and privacy requirements every phase must meet. In short:

- CVs stay in the browser. Files are parsed in the browser; only text is sent, and only for an AI action the person agreed to.
- AI routes sit behind Turnstile, a signed short-lived cookie, distributed rate limits, a daily cap and a circuit breaker.
- Every page has a nonce-based CSP. Logs never contain request content.
- Keys live only in `.env.local` or the hosting provider's settings and are never prefixed `NEXT_PUBLIC_`. Dependency install scripts are disabled in `.npmrc`.

More: `docs/architecture.md` (request flow), `docs/threat-model.md`, `docs/privacy-notes.md`, `docs/runbook.md` (rotating secrets, abuse response).

To report a vulnerability, use [private vulnerability reporting](https://github.com/MinazurRahman/TailorCV/security/advisories/new) (also listed in `/.well-known/security.txt`). Please don't open a public issue.

See `design.md` for the design contract, `TASKS.md` for the build plan, and `PROGRESS.md` for status and decisions.
