# STR-1: Make page with notes box and genre tiles
Requirements: REQ-1, REQ-3, REQ-12
Visible: yes
Product: yes
Files: app/page.tsx, app/app.css, components/make-form.tsx, components/genre-tiles.tsx, components/*.tsx, lib/shared/genres.ts, lib/shared/limits.ts, lib/shared/notes.ts, lib/shared/messages.ts, tests/unit/*, tests/e2e/*
## What
The maker opens `/` and sees the make page as in [Make page — empty](../docs/mockup.html#maker-make-empty): the title, the "Your notes" text box with its hint "Paste meeting notes, a doc, anything long and messy. At least 200 characters.", a live counter "{n} / 100,000" with comma thousands, six genre tiles (Country, Pop, Metal, Rock, Christmas, Surprise Me) with icons, none picked, and **Make my song**.
Pressing **Make my song** checks the form in the browser and shows the field errors from REQ-1 AC2–AC4 and REQ-3 AC3, as in [field errors](../docs/mockup.html#maker-make-errors). With valid notes and a genre ([ready](../docs/mockup.html#maker-make-ready)) no error shows; sending the notes arrives in STR-2.
The tiles are one radio group: arrow keys move, a focus ring shows, exactly one can be picked.
## Out of scope
Sending the notes and making a song (STR-2). The drop area (STR-9). Surprise Me's random pick (STR-2). The server-side notes check (STR-2).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Paste 1,234 characters | works | counter reads "1,234 / 100,000" |
| Pick Pop by click, then Metal by arrow key | works | only Metal is picked; focus ring visible |
| Press **Make my song** with an empty box | fails properly | "Paste your notes or drop in a document to get started." under the box |
| 84 characters | fails properly | "Add a bit more — we need at least 200 characters to find the takeaways. You have 84." |
| 100,001 characters | fails properly | "That's 100,001 characters. The limit is 100,000 — trim it, or split it into two songs." |
| Valid notes, no genre | fails properly | "Pick a genre for your song." |
| Exactly 200 and exactly 100,000 characters | edge | no length error |
| 250 characters of symbols, line breaks and odd spacing | edge | accepted with no format error (REQ-1 AC6) |
| Page at 390 and 1280; every control by keyboard; tiles at least 44 px | edge | nothing cut off; all reachable; contrast AA |
## Notes
- Messages live only in `lib/shared/messages.ts`, word for word. The checks live in `lib/shared/notes.ts` so the server can reuse them.
- Whether the count trims whitespace is not stated in the PRD; count the characters as given.
- Sample data: none needed yet.
