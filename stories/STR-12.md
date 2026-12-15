# STR-12: Delete a song from the browser that made it
Requirements: REQ-14, REQ-8, REQ-11, REQ-12
Visible: yes
Product: yes
Files: app/s/[code]/page.tsx, app/api/songs/[code]/route.ts, app/page.tsx, components/delete-dialog.tsx, components/toast.tsx, lib/songs/delete-song.ts, lib/songs/get-song.ts, lib/db/songs.ts, lib/services/audio-store.ts, lib/shared/*.ts, tests/unit/*, tests/api/*, tests/e2e/*
## What
In the browser that made a song (or remix), its song page shows **Delete**; other browsers do not see it. **Delete** opens the dialog "Delete this song?" with "Anyone with the link will see 'We can't find this song'. This can't be undone." and **Cancel** / **Delete song** ([confirm](../docs/mockup.html#maker-delete-confirm)).
**Delete song** removes the audio and the song, then opens the make page with the toast "Song deleted" ([song deleted](../docs/mockup.html#maker-deleted)). The link then shows the not-found page to everyone. Remixes of it stay.
If deleting fails, the dialog stays open with "We couldn't delete the song. Try again." or the can't-reach-the-server message, and the song is unchanged ([delete failed](../docs/mockup.html#maker-delete-failed)).
## Out of scope
Deleting from another device or after clearing cookies (PRD assumption: not possible). Undo.
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Maker deletes their song | works | make page with "Song deleted"; `/s/<code>` is the not-found page for every browser; audio removed |
| Maker deletes a song that has remixes | works | remixes still open and play |
| Another browser opens the song | fails properly | no **Delete** in the page |
| `DELETE /api/songs/<code>` from another visitor's cookie, or with no cookie | fails properly | 403; song unchanged |
| `DELETE` with no `Origin` or a foreign `Origin` | fails properly | 403; song unchanged |
| Server error on delete | fails properly | dialog open with "We couldn't delete the song. Try again."; song unchanged |
| Offline on delete | fails properly | dialog open with the REQ-11 AC1 message |
| **Cancel** | edge | dialog closes; nothing changes |
| A remix made in this browser of a teammate's song | edge | **Delete** shown on the remix page only |
| Visitor id in page HTML, responses and logs | edge | never present; page gets only "is maker: yes/no" |
| Dialog by keyboard at 390 | edge | focus trapped; Escape cancels; 44 px buttons |
## Notes
- `isMaker` in `lib/songs/delete-song.ts` is the only maker check (rule 24); `getSong` and delete both call it.
- Order of removal: the spec says audio first, then the record (BUG-6 questions this); follow the spec unless the founder rules otherwise.
- A deleted song's audio may be served by Vercel's CDN for up to 60 seconds to someone holding the file address (spec assumption).
