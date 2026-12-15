# STR-11: Remix failures stay in the remix dialog
Requirements: REQ-7, REQ-11, REQ-12
Visible: yes
Product: yes
Files: components/remix-dialog.tsx, components/progress-screen.tsx, lib/shared/messages.ts, tests/unit/*, tests/e2e/*
## What
If a remix fails, the user is back on the song page with the remix dialog open, the message above the genre tiles, the picked genre still picked, and **Try again** ([remix failed](../docs/mockup.html#teammate-remix-failed)):
- Server error: "We couldn't make the remix this time. Try again."
- No answer or offline: "We can't reach the server. Check your connection and try again."
## Out of scope
The use-limit message in the dialog (STR-13).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Fake music service fails during a remix | fails properly | dialog open; remix message; picked genre still picked |
| Offline when pressing **Remix** | fails properly | dialog open; REQ-11 AC1 message; picked genre kept |
| **Try again** after the fault clears | works | progress, then the new song page |
| Failed remix | edge | no new song row; original unchanged |
| Message focus and reading order by keyboard at 390 | edge | message announced; tiles and buttons reachable, 44 px |
## Notes
- Messages word for word from `lib/shared/messages.ts`.
