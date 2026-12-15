# STR-0: Production baseline
Requirements: none (baseline)
Visible: no
Product: no
Files: package.json, package-lock.json, .nvmrc, .env.example, .gitignore, README.md, next.config.ts, instrumentation.ts, vercel.json, drizzle.config.ts, playwright.config.ts, vitest.config.mts, eslint.config.mjs, stylelint.config.mjs, tsconfig.json, .github/dependabot.yml, checks/test, checks/lint, checks/types, scripts/seed.ts, scripts/check-structure.mjs, app/layout.tsx, app/app.css, app/page.tsx, app/error.tsx, app/global-error.tsx, app/api/_respond.ts, app/api/health/route.ts, lib/config.ts, lib/log.ts, lib/shared/errors.ts, lib/songs/health.ts, lib/db/schema.ts, lib/db/client.ts, lib/db/*.ts, lib/services/index.ts, drizzle/**, tests/unit/*, tests/api/*, tests/e2e/*, tests/fixtures/*
## What
No user-facing feature. When done, a fresh clone installs, runs, tests and deploys the way `docs/spec.md` (Engineering: Simple, Baseline for Story 0) describes, and `rules/nextjs.md` is enforced by the lint check. The make page route (`/`) renders a placeholder titled "Notes to Song" inside the root layout with the Clarity stylesheets, so later stories have a running app to build on.

Every project gets:
- The repository with the kit files already committed; this story's work on `story/STR-0`.
- CI: the kit's `pod.yml` runs `checks/test`, `checks/lint`, `checks/types` and the gitleaks secret scan on every pull request. This story fills in the three scripts.
- Release-only deploys: Vercel's production branch is `release`; `main` and `batch/*` get previews; `story/**` does not deploy (`vercel.json` `git.deploymentEnabled`).
- Health check: `GET /api/health` returns 200 with the deployed commit, or 503 when the database cannot be reached.
- Error logging: `lib/log.ts` writes one JSON line per event; `instrumentation.ts` logs uncaught request errors.
- Secrets out of code: `lib/config.ts` is the only reader of `process.env` and throws, naming the missing setting; `.env.example` lists names only, never values.
- Git hooks installed from the kit's `hooks/` (for example `git config core.hooksPath hooks`), documented in the README.
- One worked example that crosses every layer for builders to copy: the health check (`app/api/health/route.ts` → `lib/songs/health.ts` → a `lib/db` query), plus the first migration, made by `drizzle-kit generate` from `lib/db/schema.ts`, that creates the `songs` table with the columns the spec lists (link code, genre, whether Surprise Me picked it, takeaways, lyrics, audio address, maker's browser id, time made). It has one unit test, one API contract test and one end-to-end test.
- No cross-account data test: the PRD has no accounts or groups. The one per-browser rule (only the maker may delete) is tested in STR-12.
- Local only, refused in production: `npm run seed` (sample data; refuses to run when `VERCEL` or `VERCEL_ENV` is set; each later story extends it for its journey). No reader for sent messages: the product sends no email.

The baseline `docs/spec.md` gives for this app:
- Project: `create-next-app` with TypeScript, ESLint, App Router, no Tailwind, no `src/`; `next.config.ts` sets `cacheComponents: true` and `partialPrefetching: true`. Node.js 24 (24.15 or later) in `.nvmrc` and `package.json` `engines`; npm; TypeScript 6. The folder tree, `lib/config.ts` with the settings table, `lib/log.ts`, `instrumentation.ts`.
- `server-only` installed; Vitest aliases it to `tests/fixtures/empty-module.ts`; `npm run seed` is `tsx --conditions=react-server scripts/seed.ts`; `lib/db/schema.ts` does not import it.
- `lib/services/index.ts` picks real or fake text model, music and audio store from config; `OUTSIDE_SERVICES=fake` is refused when `VERCEL_ENV` is `production`. Without `BLOB_STORE_ID` audio is kept in `.tmp/audio/` and served by `app/api/dev/audio/[name]/route.ts` (404 unless the audio store is local). The fakes exist here; their song logic arrives with the stories that use them.
- Checks: each script switches to Node 24 if needed and runs `npm ci`. `checks/test` applies every migration to a fresh PGlite test database (`pglite-server`), runs `npm run test` (Vitest unit and API) then `npm run test:e2e` (Playwright against `npm run build` and `npm run start`, after `npx playwright install --with-deps chromium`). When `docs/spec.md` says `Full tests on: this computer` and `GITHUB_ACTIONS` is `true`, it skips end-to-end tests and prints "Slow tests skipped on GitHub; they run on this computer before each merge." It reads that line each run. `checks/lint` runs `npm run lint` (ESLint, Stylelint on `app/**/*.css`, `scripts/check-structure.mjs`) with every setting in the "Enforced by CI" table of `rules/nextjs.md`. `checks/types` runs `tsc --noEmit` with `strict: true`.
- Playwright `projects`: Chromium at 1280 and at 390 only.
- Vercel: `vercel.json` build command `npm run db:migrate && npm run build`; one cron `/api/cron/expire` at `0 8 * * *` (the route itself comes in STR-14; until then the daily call gets a 404, which is harmless); `git.deploymentEnabled` off for `story/**`. Neon from the Marketplace with preview branches; a public Blob store on Production and Preview; Preview sets `OUTSIDE_SERVICES=fake`; `CRON_SECRET` generated. Steps that need the founder's Vercel account are written in the README as a checklist.
- `release.config` exists; once the Vercel project exists, confirm `release.backup` runs (Neon CLI signed in) and record the `RELEASE_URL` address in the README.
- Local: `npm run db:local` starts the PGlite server.
- `.github/dependabot.yml`: weekly npm version updates.

`README.md`: what Notes to Song is and who it is for (makers and teammates, from the PRD); running it from a fresh clone (Node 24, npm, environment variable names from `.env.example`, `npm run db:local`, migrations, `npm run seed`, `npm run dev`, `OUTSIDE_SERVICES=fake` for working without keys); running tests, lint and type check (`bash checks/test`, `bash checks/lint`, `bash checks/types`, and the Playwright `projects` setting); how it deploys (Vercel, `release` is production, previews, the settings by name, release steps through `./release`, rollback with Vercel Instant Rollback then promoting the next good deployment). It links runbooks rather than repeating them.
## Out of scope
Every product screen and rule (STR-1 onward). Real calls to Claude, Eleven Music or Vercel Blob in tests. Creating the founder's Vercel, Neon, Anthropic or ElevenLabs accounts or typing key values.
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| `GET /api/health` with the test database up | works | 200 with `{ status: "ok", commit }` |
| `GET /api/health` with the database unreachable | fails properly | 503, no stack trace or connection string in the body; one log line |
| Server start with `ANTHROPIC_API_KEY` missing and `OUTSIDE_SERVICES` unset | fails properly | `lib/config.ts` throws naming `ANTHROPIC_API_KEY` |
| `OUTSIDE_SERVICES=fake` with `VERCEL_ENV=production` | fails properly | config throws; fakes refused |
| `npm run seed` with `VERCEL` set | fails properly | exits non-zero with a message; no rows written |
| `/` opened at 1280 and 390 | works | placeholder page in the Clarity layout; no horizontal scroll |
| `bash checks/lint` on a file in `lib/songs/` without `import 'server-only'`, a `console.log` outside `lib/log.ts`, a `style` prop, or an upper-case file name | fails properly | lint fails naming the rule |
| `Full tests on: this computer` in spec and `GITHUB_ACTIONS=true` | edge | `checks/test` skips end-to-end tests and prints the exact message |
| Migrations applied twice to the same database | edge | second run changes nothing and succeeds |
## Notes
- Tier: Simple. Stack and rules: `docs/spec.md`, `rules/nextjs.md`.
- `Full tests on:` is not yet set in `docs/spec.md`; the founder chooses at the stories stop. `checks/test` must read it each run whatever it says.
- Open backlog items that touch this story: BUG-4 (rule 23 `maxDuration`), BUG-5 (local audio route vs rules 1 and 2). Follow the rules as written unless the founder rules otherwise.
- Founder, 2026-12-15 (review round 2, finding 1): replace `.gitleaksignore` with a `.gitleaks.toml` that extends gitleaks' default config (`[extend] useDefault = true`) and allowlists only the exact literal `0123456789abcdef`, the old CRON_SECRET test fixture that recurs in committed review diffs. Keep every default rule. The founder approved this one exception and no other.
