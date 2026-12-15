# STR-14: Songs expire after 90 days
Requirements: REQ-13, REQ-11
Visible: yes
Product: yes
Files: app/api/cron/expire/route.ts, lib/songs/expire.ts, lib/songs/get-song.ts, lib/db/songs.ts, lib/db/makes.ts, lib/services/audio-store.ts, scripts/seed.ts, tests/unit/*, tests/api/*, tests/e2e/*
## What
A song's link stops working 90 days after that song was made; each remix counts its own 90 days. An expired link shows the not-found page ([song not found](../docs/mockup.html#teammate-not-found)). Every read of the `songs` table excludes expired rows.
A daily job, `GET /api/cron/expire` (Vercel Cron at 08:00 UTC, set in STR-0), removes expired song records and `makes` entries older than a day. Audio files expire in Blob by their 91-day `ttlDays`.
## Out of scope
Showing when a song will expire (PRD assumption: not shown). Backups of audio.
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Song made 89 days ago | works | page opens normally |
| Song made 90 days and 1 minute ago | fails properly | not-found page, 404 |
| Remix made today of a 95-day-old song | edge | remix opens; original is not found |
| Cron call with the right `Authorization: Bearer <CRON_SECRET>` | works | expired rows and day-old `makes` rows removed; others kept; 200 |
| Cron call with no or a wrong secret | fails properly | 401; nothing removed |
| Exactly 90 days to the second | edge | expired |
| Cron run with nothing to remove | edge | 200; nothing changes |
## Notes
- Rule 17: every read in `lib/db/songs.ts` includes the 90-day condition.
- Extend `npm run seed` with one expired sample song for local checking.
