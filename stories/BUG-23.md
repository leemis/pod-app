# BUG-23: Preview may not bundle the fake music fixture
Severity: high
Category: deploy
Requirements: REQ-6
Visible: no
Product: no
Files: lib/services/music.ts, next.config.ts
## What
The fake music service reads tests/fixtures/song.mp3 at runtime and next.config.ts has no outputFileTracingIncludes. If Vercel's Preview build does not bundle the file, every song made on Preview fails with music_failed. Next usually bundles fixed process.cwd() paths like this one, so review rated it under 70% likely and set it aside.
Found by review of STR-4 round 1 (.pod/reports/STR-4-review-20261216T143115Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A song made on a Vercel Preview deployment gets its audio |
## Notes
Check on the first Preview make. If it fails, add outputFileTracingIncludes for the fixture or move the fixture under public/. Founder item for the batch stop.
