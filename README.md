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

`/design-check` (dev only) renders every component and state for visual review.

## Security

`SECURITY.md` lists the security and privacy requirements every phase must meet. Keys live only in `.env.local` or the hosting provider's settings and are never prefixed `NEXT_PUBLIC_`. Dependency install scripts are disabled in `.npmrc`.

See `design.md` for the design contract, `TASKS.md` for the build plan, and `PROGRESS.md` for status and decisions.
