# STR-3: Clean lyrics in the chosen genre
Requirements: REQ-5, REQ-12
Visible: yes
Product: yes
Files: lib/songs/make-song.ts, lib/songs/lyrics.ts, lib/songs/clean-check.ts, lib/services/text-model.ts, lib/db/songs.ts, lib/songs/get-song.ts, app/s/[code]/page.tsx, components/song-lyrics.tsx, lib/shared/*.ts, scripts/seed.ts, tests/unit/*, tests/api/*, tests/e2e/*
## What
After the takeaways, the server asks Claude for lyrics in the chosen genre's style, written from the takeaways: at most 16 lines, in labelled parts (for example Verse, Chorus). The lyrics are checked against the `obscenity` English word list; a failed check rewrites them once.
The song page shows the lyrics under their part labels, as in [Song page](../docs/mockup.html#teammate-song).
## Out of scope
Recording the track (STR-4). Editing lyrics (PRD out of scope).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Make a Rock song | works | song page shows lyrics in labelled parts, at most 16 lines |
| Fake model returns 17 lines, or lines with no part label | fails properly | rejected by the schema; no song saved; error code returned |
| Fake model's first lyrics contain a swear word, the rewrite is clean | works | the clean rewrite is stored and shown |
| Both attempts contain a swear word | fails properly | no song saved; error code returned; nothing about the word in logs |
| Notes full of swearing | edge | stored lyrics pass the clean check |
| Lyrics containing `<script>` text | edge | shown as text, never as HTML |
| Exactly 16 lines | edge | accepted |
## Notes
- "Every takeaway is reflected" (REQ-5 AC2) and genre style are prompt quality; QA reads real output once keys exist.
- REQ-5 AC4 (lyrics are the words sung) is met in STR-4 by sending these lines to Eleven Music.
- Extend `npm run seed` so sample songs have lyrics.
