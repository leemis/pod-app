# BUG-30: First progress stage is never shown as current
Severity: low
Category: prd
Requirements: REQ-7
Visible: yes
Product: no
Files: components/make-form.tsx, components/progress-screen.tsx, app/api/songs/route.ts
## What
Make any song. Expected: "Reading your notes" is shown and announced as the current stage. Actual: the reading and takeaways stage lines arrive together, so the first stage is never current or announced.
Found by QA of STR-5 round 1 (.pod/reports/STR-5-qa-20261216T152620Z.md).
## Out of scope
Any change to the stages themselves.
## Test matrix
| Case | Kind | Expected |
| Make a song with a screen reader | works | "Reading your notes" is current and announced before "Finding the takeaways" |
## Notes
The stream writes the first stage line only when the second starts; flush the first line at once.
- Founder, 2026-12-16 (batch one stop): fix now. Flush the first stage line (reading) to the client as soon as the make starts, so the progress screen shows and announces "Reading your notes" as current before "Finding the takeaways" arrives.
- Founder, 2026-12-16 (answer to the blocked fix): yes. The progress screen keeps each stage current for a minimum of about 1.5 s before it shows the next; later stage lines wait in a queue and show in order. This changes the display only (components/make-form.tsx or the progress screen); the make does not wait. The song page opens when the last queued stage has had its time.
- 2026-12-16: fixed in batch one (PR #11 for BUG-16, PR #12 for BUG-30); confirmed met by the batch review round 2. Close at the founder's merge.
