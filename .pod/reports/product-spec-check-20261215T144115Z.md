role: spec-check
story: product
provider: claude
model: claude-opus-5-5
effort: high
sandbox: read
started: 2026-12-15T14:41:16Z
finished: 2026-12-15T14:44:23Z
exit: 0
tokens: input=18 cached=444307 cache_write=121910 output=17268
turns: 27
cost_usd: 1.42
verdict: changes
commits:
tests:
screenshots:
---
This is the check after the pick. Chosen tier: Simple, on Next.js and Vercel. I checked the engineering section, the Story 0 baseline and rules/nextjs.md. The policy/rules folder I was pointed to does not exist, so I used rules/nextjs.md from the project. The engineering section has the diagram, code structure and production practices. The diagram is Mermaid and shows every part of Simple, with nothing extra. The layout follows S13, and both departures from it are defended. STR-0 covers web and back end, with Chromium only and the reason given. The rules file ends with an Enforced by CI table. Every price has a source or is labelled an estimate.

I opened these sources on 2026-12-15 and they match the spec: S8 (Hobby 1 GB, 30-day block, ttlDays), S15 (BLOB_STORE_ID, 60-second cache), S16 (cacheComponents and partialPrefetching are create-next-app defaults), S17, S18 (the TypeScript 6 workaround), S19 (Node 24.15) and S22 (Cron Jobs legacy, CRON_SECRET).

1. rules/nextjs.md rule 6; Engineering, code structure and tests. Severity: high. Category: deploy. Rule 6 puts `import 'server-only'` at the top of every file in lib/db, including lib/db/schema.ts. drizzle-kit loads that file outside Next.js, and so do tsx for scripts/seed.ts and Vitest for tests of lib/songs. S17 says Next.js handles server-only "internally" and the npm package's contents are not used. Outside Next.js the package throws, so `drizzle-kit generate`, the seed script and the unit and API tests would all fail. Fix: exempt lib/db/schema.ts from rule 6 and from check-structure.mjs. In Story 0, say that vitest.config.mts and the seed script resolve server-only to an empty module.
2. Engineering, security (sessions); settings table. Severity: low. Category: prd. Nothing in the PRD or sources calls for the HMAC signature on the visitor cookie, or for VISITOR_COOKIE_SECRET. What protects REQ-14 and REQ-15 is that the id is random and never shown. A visitor can always drop the cookie, as the spec itself assumes. Fix: state that the id has at least 128 random bits, then remove the signature and the setting.
3. Engineering, access checks; rule 21. Severity: low. Category: prd. The Origin check on POST and DELETE has no requirement or source behind it. Fix: cite the "Allowed origins" section of S17, which describes the same check, or remove the check.
4. Rule 21. Severity: low. Category: prd. S22 says Vercel sends `Authorization: Bearer <CRON_SECRET>`, but the rule says to compare the header with CRON_SECRET. Fix: say the header is compared with "Bearer " followed by CRON_SECRET.
5. Engineering, input checks; rule 22. Severity: low. Category: prd. zod is cited to S17, but S17 asks for validation without naming zod. Fix: cite a dated source that names zod, or drop the tool's name.
6. Rules 11 and 12. Severity: low. Category: prd. Kebab-case file names and plural snake_case tables have no PRD reason or dated source. S13 covers only Next.js's own file names. Fix: cite a dated source for each, or remove those parts.
7. Rule 24 and the request path, step 5. Severity: low. Category: prd. getSong also compares the visitor with the maker (REQ-8 AC7), which goes against "only delete-song.ts decides". Fix: getSong calls the check exported from lib/songs/delete-song.ts, and rule 24 says so.
8. Sources, S31. Severity: low. Category: prd. S31 is listed but cited nowhere. pdfjs-dist and mammoth appear only in rule 5. Fix: cite S31 in the lib/documents line and in rule 5.
