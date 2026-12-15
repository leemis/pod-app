# STR-2: Make a song's takeaways and open its song page
Requirements: REQ-3, REQ-4, REQ-8, REQ-11, REQ-13, REQ-12
Visible: yes
Product: yes
Files: components/make-form.tsx, app/api/songs/route.ts, app/api/_respond.ts, app/s/[code]/page.tsx, app/not-found.tsx, components/song-*.tsx, lib/shared/*.ts, lib/songs/make-song.ts, lib/songs/get-song.ts, lib/songs/takeaways.ts, lib/songs/link-code.ts, lib/songs/visitor.ts, lib/songs/delete-song.ts, lib/db/songs.ts, lib/db/schema.ts, drizzle/**, lib/services/text-model.ts, lib/services/index.ts, scripts/seed.ts, tests/unit/*, tests/api/*, tests/e2e/*
## What
With valid notes and a genre, **Make my song** sends the notes and genre to `POST /api/songs`. The server turns the notes into 3–5 takeaways with Claude (fake in tests), saves the song, and the browser opens `/s/<code>`.
The song page shows the genre (for Surprise Me, "Surprise Me: {genre}"), the date and time made ("Dec 14, 2026 at 3:36 PM", the viewer's time zone), the takeaways as a numbered list and a **Make your own** link, laid out as in [Song page](../docs/mockup.html#teammate-song). Lyrics and the player follow in STR-3 and STR-4.
If fewer than 3 takeaways are found, no song is made and the make page shows "We couldn't find clear takeaways in this text. Try notes with a few decisions or action items." with the notes and genre kept ([no clear takeaways](../docs/mockup.html#maker-no-takeaways)).
A link that does not exist shows [Song not found](../docs/mockup.html#teammate-not-found) with **Make your own**. Song pages carry a "do not index" tag and are never cached. While the request runs the button is disabled, so one press makes one song.
The first make sets the visitor cookie; the song row records the maker's browser id (used in STR-12 and STR-13).
## Out of scope
Lyrics (STR-3), track and player (STR-4), the staged progress screen (STR-5), server-error and offline messages (STR-6), Copy link and Remix buttons (STR-7, STR-10), Delete (STR-12), the use limit (STR-13), expiry (STR-14).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Valid notes + Country | works | song page at `/s/<10 letters and digits>` shows "Country", the made time and 3–5 numbered takeaways |
| Surprise Me | works | page shows "Surprise Me: {one of the five}"; the stored genre is one of the five |
| Fake model returns 2 takeaways | fails properly | no song row; make page shows the REQ-4 AC5 message; notes and genre kept |
| Fake model returns a takeaway over 120 characters, or 6 takeaways, or two identical ones | fails properly | rejected by the Zod schema and checks; no song saved; error code, no provider text in the response |
| `POST /api/songs` with 199 characters, an unknown genre, or no `Origin` header | fails properly | 400 / 400 / 403 with `{ error: { code } }` |
| `/s/doesnotexist` | fails properly | not-found page with the REQ-11 AC4 text and **Make your own**; 404 status |
| Database row after a make | edge | holds takeaways, genre, Surprise Me flag, time, code, maker id; no notes column, notes not in any log line |
| Song page `<head>` and response | edge | `noindex` robots tag; not served from cache |
| Visitor cookie set to `abc` | edge | treated as no cookie; a fresh 32-hex id is set `HttpOnly; Secure; SameSite=Lax` |
| Song page at 390 and 1280 | edge | nothing cut off; keyboard reachable |
## Notes
- Deduplicating and "nothing invented" (REQ-4 AC2, AC4) depend on the prompt to Claude; tests check the shape with the fake, and QA reads real output once keys exist.
- STR-0's migration created the `songs` table. The lyrics and audio address stay empty until STR-3 and STR-4 fill them; any schema change is a new migration.
- `isMaker` is exported from `lib/songs/delete-song.ts` from this story on (rule 24), even though Delete arrives in STR-12.
- Extend `npm run seed` with two sample songs (one Surprise Me).
- REQ-11 AC4 here covers missing links; expired and deleted links reuse it in STR-14 and STR-12.
