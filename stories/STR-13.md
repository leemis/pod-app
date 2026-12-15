# STR-13: Limit of 10 songs an hour per browser
Requirements: REQ-15, REQ-12
Visible: yes
Product: yes
Files: lib/songs/use-limit.ts, lib/songs/make-song.ts, lib/songs/remix-song.ts, lib/db/makes.ts, lib/db/schema.ts, drizzle/**, components/make-form.tsx, components/remix-dialog.tsx, lib/shared/*.ts, scripts/seed.ts, tests/unit/*, tests/api/*, tests/e2e/*
## What
Each browser (visitor cookie) can make at most 10 songs in any one hour; remixes count. An 11th attempt makes no song and shows "You've made a lot of songs — try again in a few minutes." with notes, file and genre kept: on the make page for a new song ([use limit](../docs/mockup.html#maker-limit)), in the remix dialog for a remix ([remix use limit](../docs/mockup.html#teammate-remix-limit)).
A new `makes` table records a browser id and time for each make; a song being made holds a place, and a make that fails gives its place back.
## Out of scope
Limits across browsers or by IP (spec: a visitor is one browser). Clearing old `makes` rows (STR-14's daily job).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| 10 makes in an hour | works | all 10 succeed |
| 11th make within the hour | fails properly | 429; make page shows the limit message; notes and genre kept; no song, no call to the text model |
| 11th attempt is a remix | fails properly | 429; message in the remix dialog; picked genre kept |
| 9 songs made, 2 requests at the same moment | edge | exactly one succeeds; the other gets 429 |
| A make that fails | edge | its place is given back; the next make is allowed |
| The first make is 61 minutes old | edge | a new make is allowed (rolling hour) |
| Two different cookies | edge | counted separately |
| Message on the make page at 390 | edge | readable; nothing cut off |
## Notes
- The count must hold across app instances: use the database, not memory (rule 19).
- Clearing cookies resets the count; spend is capped in the provider accounts (spec assumption).
