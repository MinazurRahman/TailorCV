# Progress

## Completed

- **Phase 0: setup.** Next.js 16.5 (App Router, Turbopack), React 19, TypeScript strict, Tailwind v4, ESLint, shadcn/ui (Base UI flavour), Zod 4, Zustand 5, React Hook Form, lucide-react, dnd-kit, Vitest, Playwright. Scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `e2e`. `.env.example` added; `.env*` ignored except the example.
- **Phase 1: design plan, tokens, shell.** `docs/design-plan.md` (tokens, type, wireframes, review against the hard bans). Tokens are in `src/app/globals.css`, mapped to Tailwind via `@theme inline`. The shadcn primitives are restyled, and the app shell has a sidebar at 1024px and above, with a top bar and menu sheet below that. The route placeholders exist, and `/design-check` returns 404 in production.

## Current phase

Waiting for review of Phases 0 and 1.

## Decisions

| Decision | Reason |
|---|---|
| `--line-strong` is `#858E9E` (light) / `#646D7D` (dark) instead of `#C3C9D2` | `#C3C9D2` is 1.7:1 on white. design.md also requires 3:1 for UI borders, and input borders are the only cue that a field is a field. The two rules conflicted, so contrast won. See open question 1. |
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

## Open questions

1. Is darkening `--line-strong` to `#858E9E` acceptable? The alternative is to keep `#C3C9D2` for dividers and add a separate darker token only for input borders.
