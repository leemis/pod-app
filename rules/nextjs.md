# Rules: Next.js app (TypeScript, Postgres)

For builders and reviewers. Each rule can be checked against a diff. `[S..]` refers to `## Sources` in `docs/spec.md`; `REQ-..` to `docs/prd.md`. The structure is `docs/spec.md`, `## Engineering: Simple`.

## Layers

1. A file in `app/` parses the request, calls one function from `lib/songs`, and returns the result. It holds no SQL, no outside-service call and no business condition (limits, genres, expiry) [S13][S17].
2. `app/` and `components/` never import `lib/db` or `lib/services`. Nothing in `lib/` imports from `app/` or `components/` [S17].
3. `drizzle-orm` and `pg` are imported only in `lib/db/` and `drizzle.config.ts` [S17][S21].
4. `@anthropic-ai/sdk`, `@elevenlabs/elevenlabs-js` and `@vercel/blob` are imported only in `lib/services/`, so tests can swap them (REQ-11).
5. `pdfjs-dist` and `mammoth` [S31] are imported only in `lib/documents/`. Nothing in `app/api/`, `lib/songs`, `lib/db` or `lib/services` imports `lib/documents`, and no file in `app/api/` calls `formData()`: a document never reaches the server (REQ-13 AC1).
6. Every file in `lib/songs/`, `lib/db/` and `lib/services/` starts with `import 'server-only'` [S17]. The one exception is `lib/db/schema.ts`: drizzle-kit loads it outside Next.js, where that import throws [S38]. `lib/db/schema.ts` imports only from `drizzle-orm`.
7. `components/`, `lib/shared/` and `lib/documents/` import nothing from `lib/songs`, `lib/db`, `lib/services` or `lib/config`.
8. Read `process.env` in `lib/config.ts` only. `drizzle.config.ts`, `playwright.config.ts` and `vitest.config.mts` are the exceptions [S17].
9. Call `console` in `lib/log.ts` only. A log call passes an event name, a song code, an error code and durations; never notes, takeaways, lyrics or a visitor id (REQ-13 AC1, REQ-14 AC1).

## Folders and naming

10. New files go where the tree in `docs/spec.md` puts them. A new top-level folder or a new folder under `lib/` is a finding.
11. File and folder names under `app/`, `components/`, `lib/` and `scripts/` have no upper-case letter; words are joined by hyphens. Vercel's build tells `Header.tsx` from `header.tsx` and Windows does not [S37]. Next.js's own file names (`page.tsx`, `route.ts`, `layout.tsx`, `not-found.tsx`, `error.tsx`) and route folders such as `[code]` stay as Next.js defines them [S13].
12. Table and column names in `lib/db/schema.ts` are snake_case [S36]. Each setting has the name the settings table in `docs/spec.md` gives it, and appears in `lib/config.ts` and, by name only, in `.env.example`.
13. Test files are `tests/unit/*.test.ts`, `tests/api/*.test.ts` and `tests/e2e/*.spec.ts`. No test file lives anywhere else.

## Data

14. A diff that changes `lib/db/schema.ts` adds a new folder under `drizzle/`, made by `drizzle-kit generate`. An existing migration folder is never edited [S28].
15. A migration containing `DROP` or `RENAME` is not in the same pull request as the code that stops using that column or table: the previous build serves while the new one builds [S26].
16. `lib/db/schema.ts` has no column for notes, document text or file names, and the notes value is never passed to `lib/db`, `lib/log` or the audio store (REQ-13 AC1).
17. Only `lib/db/songs.ts` queries the `songs` table, and each of its read functions includes the 90-day condition (REQ-13 AC3).
18. No `'use cache'` directive anywhere (REQ-14 AC5, REQ-13 AC3) [S16].
19. No module-level variable holds songs, counts or visitors, and nothing outside the local audio store writes to disk: a second copy of the app must be able to run beside the first.
20. Audio is uploaded with a 91-day expiry (`ttlDays: 91`) [S8] (REQ-13 AC3).

## Requests

21. Every `POST` and `DELETE` handler, before any other work, refuses a request whose `Origin` header is missing or whose host differs from the `Host` header: the comparison Next.js makes for Server Actions [S17]. The cron handler first compares the `Authorization` header with `Bearer ` followed by `CRON_SECRET`, and answers 401 when they differ [S22].
22. A request body is parsed with a Zod schema before any field is used [S35]. Text from Claude is parsed with a Zod schema before it is used [S30].
23. The two make routes export `maxDuration = 300` [S5].
24. `isMaker`, exported from `lib/songs/delete-song.ts`, is the only code that compares a visitor id with a song's maker. Deleting and `getSong` both call it; no other file makes that comparison (REQ-14 AC1, REQ-8 AC7).
25. The visitor id is made only in `lib/songs/visitor.ts`, by `randomBytes(16)` from `node:crypto`, and set in a cookie that is `HttpOnly`, `Secure` and `SameSite=Lax`. A cookie value that is not 32 hex characters is treated as no cookie. No response body, page or log line contains a visitor id (REQ-14 AC1, REQ-15).

## Errors

26. `lib/songs` signals failure by throwing `SongError` with a code from the list in `lib/shared/errors.ts`. Adding a failure means adding a code there.
27. Route handlers build error responses only through `app/api/_respond.ts`. The body is `{ "error": { "code": "<code>" } }`. No stack trace or provider message is put in a response.
28. Failure messages shown to users are defined only in `lib/shared/messages.ts`, word for word from the PRD (REQ-11).
29. A `catch` block rethrows, throws a `SongError`, or logs through `lib/log.ts`. An empty `catch` is a finding.

## Screens

30. `app/layout.tsx` imports `docs/design/tokens.css`, then `docs/design/components.css`, then `app/app.css`. Files in `docs/design/` are never edited.
31. `app/app.css` is the only other stylesheet and holds layout only: every colour, font family, type size, radius and shadow in it is a `var(--…)` token from `docs/design/`.
32. `package.json` has no Tailwind, CSS-in-JS or component library.
33. No `style` prop, except in `components/progress-bar.tsx` (the seek bar, the reading bar and the stage segments), where it sets only `--value`.
34. `<html>` has no `data-theme` attribute: dark mode follows the device (PRD Must-haves).
35. No `dangerouslySetInnerHTML`: lyrics and takeaways come from pasted text.
36. Buttons, fields, cards, chips, lists, toasts and progress bars use the class names in `docs/design/components.css`, as the mockup does. A component that restyles one of these is a finding.

## Tests

37. No test calls Anthropic, ElevenLabs or Vercel Blob, and no test file or config holds an API key. Tests run with `OUTSIDE_SERVICES=fake`.
38. Browser engines are named only in the `projects` list of `playwright.config.ts`: Chromium at 1280 and at 390 [S19].
39. `server-only` is aliased to an empty module only in `vitest.config.mts`. No file under `lib/` or `app/` works around that import [S38].

## Enforced by CI

`checks/lint` runs `npm run lint`; `checks/types` runs `npm run types`; `checks/test` runs the tests.

| Rule | Tool | Setting |
| --- | --- | --- |
| Next.js and TypeScript defaults | ESLint, `eslint.config.mjs` | `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript` [S18] |
| 2, 3, 4, 5, 7 | ESLint | `no-restricted-imports` with `patterns`, set per folder with `files` |
| 6 | `scripts/check-structure.mjs` | fails when a file in `lib/songs/`, `lib/db/` or `lib/services/`, other than `lib/db/schema.ts`, does not start with `import 'server-only'`; fails when `lib/db/schema.ts` has that import |
| 8 | ESLint | `no-restricted-properties` for `process.env`; off for `lib/config.ts` and the three config files |
| 9 | ESLint | `no-console: error`; off for `lib/log.ts` |
| 11 | `scripts/check-structure.mjs` | fails on an upper-case letter in a path under `app/`, `components/`, `lib/` or `scripts/` |
| 13 | `scripts/check-structure.mjs` | fails on a `*.test.*` or `*.spec.*` file outside `tests/` |
| 18, 34 | ESLint | `no-restricted-syntax` for a directive starting `use cache` and for the JSX attribute `data-theme` |
| 33 | ESLint | `react/forbid-dom-props` with `forbid: ['style']`; off for `components/progress-bar.tsx` |
| 35 | ESLint | `react/no-danger: error` |
| 31 | Stylelint on `app/**/*.css`, `stylelint.config.mjs` | `color-no-hex`, `color-named: never`, `function-disallowed-list` for `rgb`, `rgba`, `hsl`, `hsla`, `oklch`; `declaration-property-value-allowed-list` holding `font-family`, `font-size`, `border-radius` and `box-shadow` to `var(--…)`, `0`, `none` or `inherit` |
| Types | TypeScript | `tsc --noEmit`, `strict: true` |
| Secrets | gitleaks (the kit's `pod.yml`) | every pull request |

`scripts/check-structure.mjs` lists files with `git ls-files --cached --others --exclude-standard`, so a file `.gitignore` ignores never fails it.

The other rules are checked by the reviewer against the diff.
