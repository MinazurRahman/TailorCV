# Runbook

How to operate TailorCV's AI features safely. See `SECURITY.md` for the requirements behind each step.

## Spending caps and quotas (SECURITY.md 3, layer D)

The app also enforces its own global daily cap (`LIMITS.aiDailyCap` in `src/lib/security/limits.ts`, default 500 provider calls per UTC day). After the cap, AI routes return "capacity reached" without calling the provider.

| Provider | Where the cap is set | What to check |
|---|---|---|
| Google Gemini | Google AI Studio → API keys → the key's project | Free tier: keep **no billing account** linked to the project, so usage stops at the free quota instead of being charged. If billing is ever enabled, set a budget with alerts in Google Cloud Billing → Budgets and alerts. Note: Google can refuse the free tier for a project ("free tier is not available for this project"); use another provider or a different project rather than enabling billing. |
| Groq | console.groq.com → Settings → Limits | The free plan has fixed request and token limits; nothing is charged. Also keep **Settings → Data Controls → Inference APIs ZDR** on: the privacy wording depends on it. |
| OpenRouter | openrouter.ai → Settings → Credits | Use `:free` models and keep credits at 0, or set a credit limit on the key (Keys → Edit → Credit limit). |
| Upstash Redis | console.upstash.com → database → Usage / Plan | The free plan stops at its limits; it never charges. Keep the database on the Free plan. |
| Cloudflare Turnstile | Free; no cap needed | Add the production domain to the widget (Turnstile → TailorCV → Settings → Hostnames). |

## Environment variables

All are server-only except `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public by design). See `.env.example`. In production, missing `SESSION_SECRET`, `TURNSTILE_SECRET_KEY`, the selected provider's key, or the Upstash variables make AI routes fail closed with a friendly 503.

## Deploy checklist

Production is https://tailorcv-tau.vercel.app (Vercel project `tailorcv`). Pushing to `main` deploys it. Don't run `vercel deploy` from a local checkout: the CLI's default ignore list drops folders named `CVS`, and on Windows that also drops `src/app/(app)/cvs`, so the My CVs pages return 404. Git deploys clone the repo and aren't affected.

1. Vercel → Project → Settings → Environment Variables (Production): `AI_PROVIDER`, the provider key, both Upstash variables, both Turnstile keys, `SESSION_SECRET`.
2. Cloudflare → Turnstile → TailorCV → Hostnames: add the production domain.
3. Groq ZDR on (above).
4. After deploy, check on the live site: `curl -sI https://<domain>/cvs` shows the CSP with a nonce, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and COOP; `/api/session` sets one cookie that is `HttpOnly; Secure; SameSite=Strict; Path=/api` with `Max-Age=1800`; an AI action works end to end; the browser console shows no CSP errors.
5. Vercel → Firewall: leave the default bot protection on.

## Rotate a secret

- **Session secret:** copy the current `SESSION_SECRET` into `SESSION_SECRET_PREVIOUS`, set a new random `SESSION_SECRET` (`openssl rand -base64 48`), deploy. Existing cookies keep working until they expire (30 minutes). Then clear `SESSION_SECRET_PREVIOUS`.
- **AI provider key:** create a new key in the provider console, update the env var, deploy, then delete the old key.
- **Upstash token:** Upstash console → database → Reset password (or `upstash redis reset-password --db-id <id>`), update `UPSTASH_REDIS_REST_TOKEN`, deploy.
- **Turnstile secret:** Cloudflare → Turnstile → widget → Rotate secret key, update `TURNSTILE_SECRET_KEY`, deploy.

## Change limits

Edit the constants in `src/lib/security/limits.ts` and deploy. The tests in `src/lib/security/routes.test.ts` read the same constants.

## Read logs safely

Server logs are one JSON line per API request: time, route, status, duration, a 12-character prefix of the hashed client key, an error code, and the provider name. They never contain CV text, job text, request bodies, raw IPs or AI output. ESLint forbids `console` in API, AI and security code, and a test sends a sentinel string through every route to check it never reaches the logs. Do not add logging that bypasses `src/lib/security/log.ts`.

## Respond to an abuse spike

1. **Turn AI off immediately:** set `AI_DISABLED=1` and redeploy. Users see "AI features are switched off for maintenance"; editing and export keep working.
2. **Tighten limits:** lower `aiPerMinute`, `aiPerHour` and `aiDailyCap` in `limits.ts` and deploy.
3. **Edge protection:** in Vercel → Firewall, enable Attack Challenge Mode, or add a rate-limit rule for `/api/ai/*`. If the domain is behind Cloudflare, enable "Under Attack" mode.
4. **Check the provider dashboard** for unexpected usage, and rotate the provider key if it may have leaked.
5. Turn AI back on (`AI_DISABLED=0`) once traffic is normal.

## Circuit breaker

After 3 provider failures (429 or 5xx) within 60 seconds, AI routes stop calling the provider for 60 seconds and return "try again in a minute". This state lives in Redis (`tcv:cb:*`), so all instances share it.
