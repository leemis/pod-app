# STR-4: Record the track and play it on the song page
Requirements: REQ-5, REQ-6, REQ-8, REQ-11, REQ-13, REQ-12
Visible: yes
Product: yes
Files: lib/songs/make-song.ts, lib/services/music.ts, lib/services/audio-store.ts, lib/services/index.ts, lib/db/songs.ts, lib/songs/get-song.ts, app/s/[code]/page.tsx, app/api/dev/audio/[name]/route.ts, components/audio-player.tsx, components/progress-bar.tsx, lib/shared/messages.ts, scripts/seed.ts, tests/fixtures/*, tests/unit/*, tests/api/*, tests/e2e/*
## What
After the lyrics, the server sends the lyric lines and genre to Eleven Music (`music_v2_5`), asking for parts that add up to 60 seconds, uploads the MP3 to Vercel Blob with `ttlDays: 91` (local `.tmp/audio/` without a Blob store), then saves the song.
The song page has the audio player from [Song page — playing](../docs/mockup.html#teammate-song): play/pause, a seek bar, and elapsed / total time as m:ss ("0:24 / 1:02"). If the audio does not load, the player shows "The song didn't load." with **Try again**, and the takeaways and lyrics still show ([audio didn't load](../docs/mockup.html#teammate-audio-failed)).
## Out of scope
Download (PRD out of scope). The staged progress screen (STR-5). Measuring the returned track's length in code (spec: QA checks).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Make a Pop song with fakes | works | song page plays the fixture MP3; time shows m:ss / m:ss; seek moves playback |
| Request to the fake music service | works | carries the stored lyric lines and the genre; part lengths add up to 60 s |
| Fake music service fails | fails properly | no song row, no stored audio file; error code returned |
| Upload fails after the track is made | fails properly | no song row; error code returned |
| Audio address returns 404 | fails properly | "The song didn't load." with **Try again**; takeaways and lyrics shown |
| **Try again** after the audio becomes reachable | edge | player loads and plays |
| Upload call | edge | `ttlDays: 91`; notes never passed to the audio store |
| Player at 390 wide, keyboard only | edge | play/pause and seek work by keyboard and touch, 44 px targets |
## Notes
- Spec assumptions to check in this story once the founder's keys are on the builder's machine: time to make a 60-second track (under 90 s assumed; REQ-7 AC5) and whether a request over the recording limit waits or is refused. Keys are pending until release; if they are not available, record that the measurement is still owed and tell the orchestrator. If 95% within 2 minutes cannot be met, stop and raise it before more is built on the service.
- Sung words matching the lyrics (REQ-5 AC4) and the 50–70 s length (REQ-6 AC1) are checked by QA listening to a real track.
- Seek bar uses `components/progress-bar.tsx`, the only file allowed a `style` prop (`--value`).
- Extend `npm run seed` so sample songs have the fixture audio.
- Founder, 2026-12-16: build and test against the fake music service (`OUTSIDE_SERVICES=fake`); the API keys are not available yet. Write the real Eleven Music call as the spec describes, but do not call it. The timing measurement against the 2-minute target (REQ-7 AC5) is deferred to just before release and is not part of this story's done.
