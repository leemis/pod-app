# STR-6: Make failures keep the notes and offer Try again
Requirements: REQ-7, REQ-11, REQ-12
Visible: yes
Product: yes
Files: components/make-form.tsx, components/progress-screen.tsx, lib/shared/messages.ts, lib/shared/errors.ts, app/api/_respond.ts, app/error.tsx, tests/unit/*, tests/api/*, tests/e2e/*
## What
If making a song fails, the maker is back on the make page with their notes and genre as they left them, and a message with **Try again**:
- Server error: "We couldn't make your song this time. Your notes are still here — try again." ([server error](../docs/mockup.html#maker-make-failed))
- No answer or offline: "We can't reach the server. Check your connection and try again." ([can't reach the server](../docs/mockup.html#maker-offline))
**Try again** sends the same notes and genre again.
## Out of scope
Remix failures (STR-11). Delete failures (STR-12). The use-limit message (STR-13). The no-takeaways message (done in STR-2).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Fake music service fails | fails properly | make page, REQ-11 AC2 make message, notes and genre unchanged |
| Network offline when pressing **Make my song** | fails properly | REQ-11 AC1 message; notes and genre unchanged |
| Connection drops mid-stream | fails properly | REQ-11 AC1 message; notes and genre unchanged |
| **Try again** after the fault clears | works | progress screen, then song page |
| Server 500 body | edge | `{ error: { code } }` only; no stack trace or provider message |
| Message and **Try again** at 390, by keyboard | edge | readable, focus moves to the message, 44 px target |
## Notes
- Every message word for word from `lib/shared/messages.ts`.
- Whether a file name stays shown (REQ-11 AC3) is tested again in STR-8 once files exist.
