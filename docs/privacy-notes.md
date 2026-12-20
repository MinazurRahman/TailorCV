# Privacy notes

Exactly what data goes where. The privacy page (`/privacy`) and the consent dialog are written from this file; `src/lib/ai/providers-info.ts` holds the provider wording they show. Update all three together.

Provider terms were read on 2026-12-19. Re-check them when changing provider, and at least every six months.

## In the browser (never sent to TailorCV to be stored)

| localStorage / sessionStorage key | Contents |
|---|---|
| `tailorcv:cvs` | Every CV, in full (including any cover letter, tracked application and the job analysis it was tailored for), including the photo if one was added: a 320 px JPEG re-encoded in the browser, which drops camera and GPS metadata. The photo is never sent to the server, not even with the tailor request. |
| `tailorcv:tailor` | The current tailoring session: job text, job analysis, suggested changes, decisions |
| `tailorcv:ai-consent` | `v<version>:<provider>` once the person agrees to AI use (localStorage if "Don't show again" was ticked, otherwise sessionStorage) |
| `tailorcv:theme` | `light` or `dark` once the person uses the theme toggle; without it the device setting decides |
| `tailorcv:unreadable` | Stored CVs that no longer match the schema, kept rather than deleted |

None of this is encrypted. Settings explains that, and "Delete all my data" removes every `tailorcv:` key from localStorage and sessionStorage.

Uploaded files are read in a Web Worker in the browser. Only the extracted text is ever sent, and only to `/api/ai/parse-cv`.

## Sent to TailorCV's server, and on to the AI provider

Only when the person triggers an AI action, after consent and the bot check:

| Route | What is sent | Notes |
|---|---|---|
| `/api/ai/analyze-job` | Job description text, optional job title and company | |
| `/api/ai/tailor` | The CV and the job analysis, plus skills the person confirmed | The server strips name, email, phone, location and links before calling the model (`cvForModel`) |
| `/api/ai/parse-cv` | Text extracted from an uploaded file | Contains whatever the CV contains, including contact details |
| `/api/ai/cover-letter` | The CV (without its photo) and the job analysis stored with the tailored CV | As for tailoring, the model gets no name, contact details or links. The browser adds the greeting, the sign-off and the person's name. Each paragraph is checked for claims the CV doesn't support. |
| `/api/session` | The Turnstile token | |

The server keeps none of this text. Logs hold only time, route, status, duration, a hashed client key, an error code and the provider name (`src/lib/security/log.ts`, enforced by lint and a sentinel test).

## Stored by TailorCV's services

| Service | What | How long |
|---|---|---|
| Upstash Redis | Rate-limit counters and in-flight locks, keyed by HMAC hashes of the IP and the anonymous session id | Minutes to hours (window length) |
| Upstash Redis | Daily AI-call counter | 2 days |
| Upstash Redis | Job analysis cache (title, company, skills extracted from a public job post), keyed by a SHA-256 hash of the input | 1 hour |
| Vercel | Platform request logs (IP, URL, status), under Vercel's terms | Per Vercel's plan |

## AI providers

### Groq (current: `AI_PROVIDER=groq`)
- **Training:** "Groq is not permitted to use Inputs or Outputs for training or fine-tuning any AI Model Services or other models" (Services Agreement 4.2, https://console.groq.com/docs/legal/services-agreement).
- **Retention:** "By default, Groq does not retain customer data for inference requests." Groq "may temporarily log inputs and outputs" when troubleshooting reliability errors or investigating suspected abuse, and "these logs are retained for up to 30 days" (https://console.groq.com/docs/your-data).
- **Zero Data Retention:** "All customers may enable Zero Data Retention (ZDR) in Data Controls settings." It's opt-in. **Required for TailorCV:** "Inference APIs ZDR" is on in the Groq console (Settings → Data Controls), which opts out of the 30-day logs above. `providers-info.ts` tells users Groq keeps nothing, so if ZDR is ever turned off, change that wording the same day. A new Groq account or org must turn it on before its key is used.
- **Location:** customer data is kept in Google Cloud buckets in the United States.

### Google Gemini (not used)
On the unpaid tier, "Google uses the content you submit ... to provide, improve, and develop" its products, "human reviewers may read, annotate, and process your API input and output", and Google says "Do not submit sensitive, confidential, or personal information to the Unpaid Services" (https://aistudio.google.com/docs/terms, effective 2026-03-23). CVs are personal information, so **don't use Gemini's unpaid tier for TailorCV**. The paid tier doesn't use prompts to improve products, but it needs billing, which the project's free-tooling rule rules out.

### OpenRouter (supported, not used)
OpenRouter itself doesn't train on inputs or outputs, but "Some Model Providers may use your Inputs and Outputs for model training" (https://openrouter.ai/privacy). TailorCV sends `provider: { data_collection: "deny" }` with every request, so OpenRouter only routes to providers that don't collect user data. OpenRouter calls its labels "not a definitive source", so check the chosen model's provider before switching.

## Cloudflare Turnstile
Turnstile reads client signals "such as client IP address, TLS Fingerprint, User-Agent Header and Sitekey". Its stated purpose is "not to identify, profile or target any individuals but solely to detect and block bots". Cloudflare also uses the signals to improve its bot detection (https://www.cloudflare.com/turnstile-privacy-policy/).

## Not used
No analytics, session replay, advertising, chat widgets or tracking cookies. Fonts are self-hosted through `next/font`, so no requests go to Google Fonts at runtime.
