# TailorCV

Tailor a CV to a job description, review every suggested change, and export an ATS-friendly DOCX, PDF or plain-text file. CV data stays in the browser.

## Run it

```bash
npm install
cp .env.example .env.local   # AI_PROVIDER=mock needs no key
npm run dev                  # http://localhost:3000
```

## Checks

```bash
npm run lint
npm run typecheck
npm test                     # Vitest unit tests
npx playwright install chromium && npm run e2e
```

`/design-check` (dev only) renders every component and state for visual review.

See `design.md` for the design contract, `TASKS.md` for the build plan, and `PROGRESS.md` for status and decisions.
