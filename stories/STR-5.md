# STR-5: Progress screen while the song is made
Requirements: REQ-7, REQ-12
Visible: yes
Product: yes
Files: components/make-form.tsx, components/progress-screen.tsx, components/progress-bar.tsx, app/api/songs/route.ts, lib/songs/make-song.ts, lib/shared/stream-events.ts, lib/log.ts, tests/unit/*, tests/api/*, tests/e2e/*
## What
After **Make my song**, the screen from [Making your song](../docs/mockup.html#maker-making) shows four stages in order: "Reading your notes", "Finding the takeaways", "Writing the lyrics", "Recording the song". Finished stages show a check; the current one is highlighted. The server streams one JSON line per stage; the last line carries the link code, and the song page opens.
The button cannot be pressed twice. A `song_ready` log line with the duration in milliseconds lets the 2-minute target be measured.
## Out of scope
Remix stages (STR-10). Failure messages (STR-6).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Make a Christmas song with fakes | works | four stages appear in order, each checked as it finishes; song page opens |
| Stream from `POST /api/songs` | works | one JSON line per stage, then a final line with the code |
| Stream ends with an error line | fails properly | progress screen closes; no song page opened; the error code reaches the browser (messages in STR-6) |
| Double click or Enter twice on **Make my song** | edge | exactly one request and one song |
| Maker closes the tab mid-make | edge | no song row is saved |
| Log line on success | edge | `song_ready` with code and milliseconds; no notes, takeaways, lyrics or visitor id |
| Progress screen at 390 and by screen reader | edge | stages readable; current stage announced |
## Notes
- `maxDuration = 300` on the route (rule 23; see BUG-4).
- REQ-7 AC5 (95% in 2 minutes) is measured from `song_ready` in production; the STR-4 measurement is the early check.
