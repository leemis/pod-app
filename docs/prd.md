# PRD

## Founder's words

Recorded 2026-12-14.

> Build a fun, zero-login web app where anyone can paste long, messy text or drop in a document (like 30+ minute meeting notes), pick a music genre (Country, Pop, Metal, Rock, Christmas, or Surprise Me), and turn it into a catchy ~60-second song snippet.
>
> Instead of singing the whole document, the app should condense and deduplicate all the rambling into 3 to 5 core takeaways, turn those into short, clever song lyrics, and generate a 1-minute track with vocals. Once generated, give the user a clean, shareable link with an audio player, the lyrics, the key takeaways, and a "Remix in Another Genre" button so teammates can easily turn the same notes into a different style of music. Keep the interface super simple, playful, and fast—no accounts or complicated setup required.

Look: Clarity (chosen 2026-12-14 from the kit's built-in looks).

Answers recorded 2026-12-14 (the founder accepted all seven recommendations):

1. The pasted notes are not kept. Only the takeaways, lyrics, genre, time made and audio are stored; the original notes are discarded once the takeaways are made. Remixes reuse the takeaways.
2. Songs and their links last 90 days from when the song is made, then they are removed; the link then shows "We can't find this song".
3. Only the browser that made a song can delete it, with a Delete button on that song page. Nobody else can.
4. Production-ready means: a limit of 10 songs per hour per visitor with the message "You've made a lot of songs — try again in a few minutes."; 95% of songs ready within 2 minutes; lyrics kept clean, with no swearing.
5. Editing the takeaways or lyrics is not included.
6. Downloading the audio is not included in the first release; the link is the way to share.
7. A song page does not link to the other genre versions of the same notes.

Change asked 2026-12-14: fix the mockup's two notes boxes whose opening textarea tags have no closing bracket (mockup lines 223 and 600), so every section renders again. Nothing else changes.

Approved 2026-12-14: the founder approved the PRD and the mockup (prd round 6, prd-check round 3 pass) with the word "Approved". BUG-1 and BUG-2 stay in the backlog.

Tier stop, 2026-12-14. Hosting: the founder already has a provider, Vercel.
Stack: the founder has none in mind and asked for a recommendation.
Tier pick, 2026-12-15: the founder chose Simple with the recommended stack (TypeScript, Next.js, Postgres on Neon, Vercel Blob, Claude for takeaways and lyrics, ElevenLabs Eleven Music for the track), on Vercel.
Settings, 2026-12-15: product name = "Notes to Song" (the working name is now the name).
Web address: the free vercel.app address Vercel gives the project; the exact name is known once the project is created. A custom domain may replace it later.
API keys: later. The founder will create the Anthropic and ElevenLabs (paid plan) accounts and paste the keys into Vercel's environment settings before release.
Engineering approved 2026-12-15: the founder said "Yes, looks right" to the Simple-tier engineering plan (spec round 4, spec-check round 4). BUG-3 to BUG-6 stay in the backlog.
Stories stop, 2026-12-15. Pace: build straight through (no planned stops in a batch; a demo is offered at each batch's end).
Full tests: on GitHub, for every pull request.
Build approved 2026-12-15: the founder approved the story order STR-0 to STR-15 as written and said "build".
Batch one, STR-0, 2026-12-15: the founder approved allowlisting the test fixture literal in the secret scan ("Yes, allowlist it"): add a .gitleaks.toml that extends gitleaks' default config and allowlists only the exact literal 0123456789abcdef, and remove .gitleaksignore. No other scan exception is approved.
Batch one, STR-4, 2026-12-16: the founder chose "Build with the fake". STR-4 is built and tested against the fake music service; the real ElevenLabs code is written but not called. The Eleven Music timing check (95% within 2 minutes) moves to just before release, once the API keys exist.
Batch one stop, 2026-12-16: after the demo the founder chose to fix both open mockup differences now ("Both"): BUG-16 (Make your own belongs in the app bar as a text link, per the mockup) and BUG-30 (the first progress stage must show as current before the second).
BUG-30, 2026-12-16: the founder agreed ("Yes, 1.5 s") that the progress screen keeps each stage on screen for a minimum of about 1.5 seconds before showing the next, with later stages queued in order. Display only: the make itself does not wait.
Batch one stop, 2026-12-17: the founder merged the kit upgrade to 0.6.3 ("Yes, upgrade"; PR #18).
BUG-7, 2026-12-17: the founder chose "Keep flat, fix rule": migrations stay flat files as drizzle-kit writes them; rule 14 and the spec's folder tree are corrected to match.
BUG-38, 2026-12-17: the founder chose "Turn it off": the Next.js agent-instructions feature is disabled in next.config.ts so npm run dev never writes AGENTS.md.
Secret-scan exceptions, 2026-12-17: the founder chose "Ask each time". No role adds a scan exception on its own; each one is asked of the founder, naming the literal and the file. The founder said yes to protecting the scan config ("Yes, add it"): the scan-config check in .github/workflows/scan-config.yml fails any pull request that changes .gitleaks.toml, .github/CODEOWNERS or itself, and GitHub ruleset "Scan config is the founder's" requires it, with repository admins as the only bypass. Proven with throwaway PR #20 (blocked, never merged).
Merging, 2026-12-17: the founder said "please merge everything moving forward": the orchestrator merges pull requests into batches and main itself once their checks pass. Releases to production are still asked.
Dependabot, 2026-12-17: the founder left PRs #14 to #17 unmerged; under the standing merge answer the orchestrator merged the two minor bumps (#14 elevenlabs-js, #15 obscenity) and closed the two major ones (#16 TypeScript 7 conflicts with the TypeScript 6 pin and fails checks; #17 @types/node 26 does not match the Node 24 runtime). Dependabot now ignores major bumps of those two packages.
Backlog, 2026-12-17: the founder said "only fix high and critical, log the rest". Bugs of medium or low severity stay filed in stories/ and get no fix role; only high and critical bugs are fixed. The BUG-7 and BUG-38 picks stay recorded for whenever those files are next touched.

## Users

- **Maker**: anyone with a browser who has long, messy text (meeting notes, a doc) and wants a short, fun song that sums it up, without signing up.
- **Teammate**: anyone who opens a shared song link. Wants to hear the song, read the lyrics and takeaways, and remix the same notes into another genre.

Both are anonymous visitors. There are no accounts and no other roles.

## Journeys

**JRN-1 Make a song from pasted text** (core flow)
1. The maker opens the app's make page.
2. They paste their notes into the text box.
3. They pick a genre: Country, Pop, Metal, Rock, Christmas or Surprise Me.
4. They press **Make my song**.
5. A progress screen shows the stages: reading the notes, finding the takeaways, writing the lyrics, recording the song.
6. The song page opens at its own link, with the audio player, lyrics, 3–5 takeaways, a copy-link button and **Remix in Another Genre**.
7. They copy the link and send it to teammates.

**JRN-2 Make a song from a document**
1. The maker opens the make page.
2. They drop a document on the drop area, or choose one with the file picker.
3. The document's text fills the text box, where they can see it.
4. They continue from JRN-1 step 3.

**JRN-3 Listen to a shared song**
1. A teammate opens a song link.
2. They see the song page: genre, the date it was made, the player, the takeaways and the lyrics.
3. They press play and follow the lyrics.

**JRN-4 Remix in another genre**
1. On a song page, the maker or a teammate presses **Remix in Another Genre**.
2. A genre picker opens; the song's current genre is marked and cannot be picked.
3. They pick another genre (or Surprise Me) and press **Remix**.
4. The progress screen shows the stages for the remix.
5. A new song page opens at a new link with the same takeaways, new lyrics and a new track. The original song and link are unchanged.

**JRN-5 Delete a song**
1. The maker opens a song they made, in the same browser they made it in.
2. They press **Delete**.
3. A dialog asks them to confirm.
4. They press **Delete song**.
5. The make page opens with the toast "Song deleted". Anyone opening the link now sees "We can't find this song".

## Core flow

JRN-1: paste messy notes, pick a genre, get a ~60-second song with a shareable link.

## Requirements

**REQ-1 Notes text box** (JRN-1, JRN-2)
- AC1: The make page has one text box labelled "Your notes". Visible hint text under the box (not a placeholder) reads "Paste meeting notes, a doc, anything long and messy. At least 200 characters."
- AC2: The notes are required. Pressing **Make my song** with an empty box shows under it: "Paste your notes or drop in a document to get started."
- AC3: The notes must be at least 200 characters. Fewer shows: "Add a bit more — we need at least 200 characters to find the takeaways. You have {n}."
- AC4: The notes may be at most 100,000 characters. More shows: "That's {n} characters. The limit is 100,000 — trim it, or split it into two songs."
- AC5: A live counter under the box shows the count as "{n} / 100,000", with thousands separated by commas.
- AC6: Any plain text is accepted; no format is required.

**REQ-2 Document drop** (JRN-2)
- AC1: The make page has a drop area labelled "Drop a document" with a **Choose file** button. Dropping a file anywhere on the drop area or choosing one has the same result.
- AC2: Accepted types: .txt, .md, .docx and .pdf, up to 10 MB.
- AC3: On success, the document's text replaces the text box's content, and the drop area shows the file name and a **Remove** button. Remove clears the file name and the text box.
- AC4: Another file type shows: "We can't read .{ext} files. Use a .txt, .md, .docx or .pdf file." The text box is unchanged.
- AC5: A file over 10 MB shows: "That file is over 10 MB. Try a smaller file, or paste the text instead." The text box is unchanged.
- AC6: A file with no readable text (for example a scanned PDF) shows: "We couldn't find any text in that file. If it's a scan, paste the text instead." The text box is unchanged.
- AC7: The extracted text is checked by REQ-1's length rules.
- AC8: While a file is read, the drop area shows "Reading {file name}…" and **Make my song** is disabled.

**REQ-3 Genre pick** (JRN-1, JRN-4)
- AC1: Six genre choices are shown as tiles, each with an icon and name: Country, Pop, Metal, Rock, Christmas, Surprise Me.
- AC2: Exactly one genre is picked. None is picked at first.
- AC3: Pressing **Make my song** with no genre shows: "Pick a genre for your song."
- AC4: Surprise Me picks one of the five named genres at random. The song page shows the genre that was picked, labelled "Surprise Me: {genre}".
- AC5: The tiles work by keyboard as one radio group, with a visible focus ring.

**REQ-4 Condensing into takeaways** (JRN-1, JRN-2)
- AC1: The notes become 3 to 5 takeaways.
- AC2: No two takeaways say the same thing; repeated points in the notes become one takeaway.
- AC3: Each takeaway is one plain sentence of at most 120 characters.
- AC4: Each takeaway comes from the notes; nothing is invented that the notes do not say.
- AC5: If fewer than 3 takeaways can be found, no song is made and the make page shows: "We couldn't find clear takeaways in this text. Try notes with a few decisions or action items." The notes and genre are kept.

**REQ-5 Lyrics** (JRN-1, JRN-4)
- AC1: Lyrics are written from the takeaways, in the style of the chosen genre.
- AC2: Every takeaway is reflected in the lyrics.
- AC3: The lyrics fit a song of about 60 seconds: at most 16 lines, in labelled parts (for example Verse, Chorus).
- AC4: The lyrics are the words sung in the track.
- AC5: The lyrics are clean: no swearing, even when the notes contain it.

**REQ-6 The track** (JRN-1, JRN-4)
- AC1: The track is between 50 and 70 seconds long.
- AC2: It has sung vocals singing the lyrics, and music in the chosen genre.
- AC3: It plays in current desktop and phone browsers.

**REQ-7 Progress while making** (JRN-1, JRN-4)
- AC1: After **Make my song**, a progress screen shows four stages in order: "Reading your notes", "Finding the takeaways", "Writing the lyrics", "Recording the song". After **Remix**, it shows only "Writing the lyrics" and "Recording the song", because a remix reuses the stored takeaways and never reads the notes (REQ-13 AC2). Finished stages show a check; the current one is highlighted.
- AC2: The make button cannot be pressed twice; one press makes one song.
- AC3: When the song is ready, its song page opens.
- AC4: If making a new song fails, the maker returns to the make page with the failure message from REQ-11, and their notes and genre are kept. If a remix fails, the user returns to the song page with the remix dialog open, showing the REQ-11 message above the genre tiles, with the genre they picked still picked.
- AC5: 95% of songs and remixes are ready, with their song page open, within 2 minutes of pressing **Make my song** or **Remix**.

**REQ-8 Song page and link** (JRN-1, JRN-3)
- AC1: Each song has its own link that opens its song page in any browser, with no sign-in.
- AC2: The link is short and hard to guess (at least 8 random letters and digits). Songs are not listed anywhere and are not shown to search engines.
- AC3: The page shows the genre, the date and time made (for example "Dec 14, 2026 at 3:36 PM", 12-hour clock, in the viewer's own time zone), an audio player, the takeaways as a numbered list and the lyrics with their part labels.
- AC4: The player has play/pause, a seek bar, and the elapsed and total time as m:ss (for example 0:24 / 1:02).
- AC5: The page has **Copy link** and **Remix in Another Genre**.
- AC6: The page has a **Make your own** link back to the make page.
- AC7: In the browser that made the song, the page also has **Delete** (REQ-14). In any other browser it does not.

**REQ-9 Copy link** (JRN-1)
- AC1: **Copy link** copies the song's full link and shows a toast: "Link copied".
- AC2: If the browser blocks copying, the link is shown selected in a field with: "Copy this link to share your song."

**REQ-10 Remix in another genre** (JRN-4)
- AC1: **Remix in Another Genre** opens a genre picker with the six tiles. The current genre is marked "Current" and cannot be picked. For a Surprise Me song, the genre it became is the current one.
- AC2: Surprise Me in a remix picks one of the four other named genres at random.
- AC3: **Remix** is disabled until a genre is picked. **Cancel** closes the picker.
- AC4: The remix uses the same takeaways as the song it came from; it writes new lyrics and a new track (REQ-5, REQ-6).
- AC5: The remix gets its own new link and song page. The original song is unchanged.
- AC6: Anyone with the link can remix; no sign-in is needed.

**REQ-11 Failures** (all journeys)
- AC1: When the server does not answer or the device is offline: "We can't reach the server. Check your connection and try again." with **Try again**.
- AC2: When the server returns an error: "We couldn't make your song this time. Your notes are still here — try again." with **Try again**. For a remix: "We couldn't make the remix this time. Try again."
- AC3: In every failure the notes, file and genre stay as the user left them.
- AC4: A song link that does not exist shows a page: "We can't find this song. The link may be mistyped, or the song is no longer available." with **Make your own**.
- AC5: If the audio does not load on a song page, the player shows: "The song didn't load." with **Try again**; the takeaways and lyrics still show.

**REQ-12 Screens and access** (all journeys)
- AC1: Every page works at 390 and 1280 pixels wide with nothing cut off.
- AC2: Every action works by keyboard and touch, with touch targets at least 44 pixels.
- AC3: Text contrast meets WCAG 2.2 AA.

**REQ-13 What is kept, and for how long** (JRN-1, JRN-2, JRN-3, JRN-4)
- AC1: The pasted notes and any dropped document are not kept. Once the takeaways are made, they are discarded; only the takeaways, lyrics, genre, time made and audio are stored for each song.
- AC2: A remix reuses the stored takeaways; it never needs the original notes.
- AC3: A song and its link last 90 days from when that song was made. After that the song is removed and its link shows the REQ-11 AC4 page.
- AC4: Each remix has its own 90 days, counted from when the remix was made.

**REQ-14 Delete a song** (JRN-5)
- AC1: Only the browser that made a song sees **Delete** on its song page. No other browser can delete it.
- AC2: **Delete** opens a dialog: "Delete this song?" with "Anyone with the link will see 'We can't find this song'. This can't be undone." and the buttons **Cancel** and **Delete song**.
- AC3: **Cancel** closes the dialog; nothing changes.
- AC4: **Delete song** removes the song, its audio, takeaways and lyrics, then opens the make page with the toast "Song deleted".
- AC5: After deletion, the song's link shows the REQ-11 AC4 page to everyone.
- AC6: Remixes made from the song are separate songs and are not deleted.
- AC7: If deleting fails, the dialog stays open with "We couldn't delete the song. Try again." (or the REQ-11 AC1 message when the server can't be reached), and the song is unchanged.

**REQ-15 Use limit** (JRN-1, JRN-2, JRN-4)
- AC1: A visitor can make at most 10 songs in any one hour. Remixes count as songs.
- AC2: An 11th attempt within the hour makes no song and shows: "You've made a lot of songs — try again in a few minutes." The notes, file and genre are kept.
- AC3: The message appears on the make page for a new song, and in the remix dialog for a remix.

## Out of scope

- Accounts, sign-in, profiles or saved song libraries.
- Choosing a voice, tempo, length or mood beyond the six genres.
- Singing the whole document; songs other than about 60 seconds.
- Editing takeaways or lyrics before or after making (see Assumptions).
- Downloading the audio file (see Assumptions).
- Genres other than the six named.
- Comments, likes, or a public gallery of songs.

## Must-haves

- **Accounts**: none. Nobody signs in. Makers and teammates are anonymous visitors.
- **Data privacy**: stored per song: the takeaways, lyrics, genre, time made and the audio. The pasted notes and documents are discarded once the takeaways are made (REQ-13). Anyone with a song's link may see and hear it; songs are unlisted and hidden from search engines (REQ-8 AC2). Songs are removed 90 days after they are made (REQ-13). Only the browser that made a song can delete it (REQ-14).
- **Where it runs**: a web app in current desktop and phone browsers (Chrome, Safari, Edge, Firefox), at 390 and 1280 pixels wide.
- **Production-ready means**: every requirement above passes; the failure messages in REQ-11 appear when the server errors or does not answer; dark mode follows the device (see Assumptions); at most 10 songs per hour per visitor (REQ-15); 95% of songs ready within 2 minutes (REQ-7 AC5); lyrics kept clean, with no swearing (REQ-5 AC5).

## Assumptions

- Working name in the mockup is "Notes to Song" until the founder names the product.
- Users write English and are in the United States: dates as "Dec 14, 2026", 12-hour times with AM/PM, numbers with comma thousands.
- Notes and lyrics are in English only.
- Limits: notes 200–100,000 characters; documents .txt, .md, .docx, .pdf up to 10 MB.
- A dropped document replaces the text box's content rather than adding to it.
- No genre is picked at first; the maker must choose one.
- Remixes reuse the original takeaways, so every version of the same notes says the same points.
- If the maker leaves the progress screen before the song is ready, that song is not made.
- The song page looks the same to the maker and to teammates, except that the maker's browser also shows **Delete**.
- Editing the takeaways or lyrics is not included (founder's answer 5).
- Downloading the audio is not included in the first release (founder's answer 6).
- A song page does not link to the other genre versions of the same notes (founder's answer 7).
- Deleting asks for confirmation first, because it can't be undone and affects everyone with the link.
- If the maker clears their browser data or uses another device, they can no longer delete their songs; the songs still expire after 90 days.
- A "visitor" for the use limit is one browser; the spec decides how to tell visitors apart.
- The clean-lyrics rule covers the lyrics and the sung track; takeaways state what the notes say.
- The song page does not show when the song will expire.
- Each takeaway is at most 120 characters, so it reads as one short line (REQ-4 AC3).
- Lyrics are at most 16 lines, about what fits in 60 seconds of singing (REQ-5 AC3).
- "About 60 seconds" means a track of 50 to 70 seconds (REQ-6 AC1).
- A song link has at least 8 random letters and digits, so links can't be guessed (REQ-8 AC2).
- Dark mode follows the device's setting, because the chosen Clarity look works that way; there is no in-app switch.
- A remix's progress screen skips "Reading your notes" and "Finding the takeaways", because it reuses the takeaways (REQ-7 AC1).
- A failed remix keeps the user in the remix dialog on the song page, like the use-limit message (REQ-7 AC4, REQ-15 AC3).
