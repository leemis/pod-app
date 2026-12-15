# STR-10: Remix in another genre
Requirements: REQ-10, REQ-3, REQ-7, REQ-13, REQ-12
Visible: yes
Product: yes
Files: app/s/[code]/page.tsx, app/api/songs/[code]/remix/route.ts, components/remix-dialog.tsx, components/genre-tiles.tsx, components/progress-screen.tsx, lib/songs/remix-song.ts, lib/songs/make-song.ts, lib/db/songs.ts, lib/shared/*.ts, scripts/seed.ts, tests/unit/*, tests/api/*, tests/e2e/*
## What
The song page gains **Remix in Another Genre**. It opens a dialog with the six tiles ([pick another genre](../docs/mockup.html#teammate-remix-picker)); the current genre is marked "Current" and cannot be picked (for a Surprise Me song, the genre it became). **Remix** is disabled until a genre is picked; **Cancel** closes the dialog.
**Remix** shows the progress screen with only "Writing the lyrics" and "Recording the song" ([making the remix](../docs/mockup.html#teammate-remix-making)). A new song page opens at a new link with the same takeaways, new lyrics and a new track ([remix song page](../docs/mockup.html#teammate-remix-song)). The original song is unchanged. Surprise Me picks one of the four other named genres. Anyone with the link can remix; the remix is a new song with its own 90 days, made by the browser that pressed **Remix**.
## Out of scope
Remix failure and use-limit messages (STR-11, STR-13). Links between versions of the same notes (founder's answer 7).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Remix a Country song as Metal | works | new `/s/<code>`; same takeaways; new lyrics and audio; genre "Metal" |
| Original after the remix | works | same code, genre, lyrics and audio as before |
| Remix stream | works | exactly two stages; final line carries the new code |
| `POST .../remix` with the current genre | fails properly | 400 with an error code; no song made |
| `POST .../remix` for a missing code or with no `Origin` | fails properly | 404 / 403 |
| Remix a "Surprise Me: Rock" song with Surprise Me | edge | "Rock" marked Current; result is one of Country, Pop, Metal, Christmas, shown "Surprise Me: {genre}" |
| **Remix** before picking; **Cancel** | edge | **Remix** disabled; Cancel closes, nothing sent |
| Remix row | edge | its own time made; the notes are never requested or needed |
| Dialog by keyboard at 390 | edge | focus held in the dialog; tiles as a radio group; Escape closes |
## Notes
- Reuse the lyrics and track steps from `make-song.ts`; the remix never calls the takeaways step.
- `maxDuration = 300` on the route (rule 23).
- BUG-1 (remix page Delete in the mockup) and BUG-2 ("Current" chip overlap) are open mockup bugs; follow the PRD: Delete appears for the browser that made the remix (STR-12).
- Extend `npm run seed` with a remix of a sample song.
