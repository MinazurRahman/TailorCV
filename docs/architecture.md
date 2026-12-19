# Architecture

CV data lives in the browser (localStorage). The server is stateless: it proxies AI requests and holds no CV content. Phase 8 expands this document.

## Request flow for an AI action

```
Browser                          Vercel (any instance)                         Services
-------                          ---------------------                         --------
Turnstile widget ── token ──▶  POST /api/session                          ──▶ Cloudflare siteverify
                 ◀─ HttpOnly AI-session cookie (30 min, signed) ─┘

POST /api/ai/<route> ──────▶  1. same origin (Origin / Sec-Fetch-Site)        403
  JSON body + cookie            2. AI-session cookie valid                    401
                                3. JSON only, size limit, strict Zod          415 / 413 / 400
                                4. kill switch (AI_DISABLED)                  503
                                5. sliding-window limits, IP and session  ──▶ Upstash Redis   429
                                6. one in-flight request per client       ──▶ Upstash Redis   429
                                7. task lock (looks like a CV / job?)         422
                                8. cache (analyze-job, hashed key)        ──▶ Upstash Redis
                                9. circuit breaker + daily cap            ──▶ Upstash Redis   503
                               10. provider call, 30 s timeout, abort on disconnect ──▶ Gemini / Groq / OpenRouter
                               11. JSON + schema validation, one repair retry      502
                               12. no-fabrication review (tailor)                  502 / flags
                 ◀─ JSON ─────  log: route, status, duration, hashed key, code (no content)
```

## Where each SECURITY.md layer lives

| Layer | Code |
|---|---|
| A: platform and edge | Vercel's load balancing and Firewall; see `docs/runbook.md`. No custom load balancing: every instance is stateless, so any instance can serve any request. |
| B: distributed rate limits | `src/lib/security/store.ts` (`UpstashStore`; `MemoryStore` for local development only), constants in `limits.ts` |
| C: bot challenge | `src/components/security/turnstile-check.tsx`, `src/app/api/session/route.ts`, `src/lib/security/session.ts` |
| D: cost protection | Daily cap and circuit breaker in `ai-route.ts` and `store.ts`; max output tokens and timeout in `limits.ts`; cache in `analyze-job/route.ts` |
| E: request hygiene | `src/lib/security/request.ts`, typed errors in `errors.ts` |
| Web security | CSP with per-request nonces in `src/proxy.ts`; other headers in `next.config.ts` |
| AI safety | Prompts in `src/lib/ai/prompts/` (inputs as delimited data), `sanitize.ts`, `task-lock.ts`, strict output schemas in `schemas.ts`, no-fabrication review in `validate.ts` |

## Why there's no load balancer in the app

Vercel runs each route as a serverless function and spreads requests across instances. All shared state (limits, locks, the daily cap, the circuit breaker, the cache) is in Upstash Redis, so behaviour doesn't depend on which instance answers. In-memory limiting is used only for local development, and production refuses to run AI routes without Redis.
