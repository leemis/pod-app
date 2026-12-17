# BUG-14: Notes error codes form a second list beside ERROR_CODES
Severity: low
Category: prd
Requirements: REQ-1, REQ-11
Visible: no
Product: no
Files: lib/shared/notes.ts, lib/shared/errors.ts
## What
lib/shared/notes.ts defines notes_empty, notes_too_short and notes_too_long apart from ERROR_CODES in lib/shared/errors.ts; the spec says there is one list.
Found by review of STR-1 round 1 (.pod/reports/STR-1-review-20261215T194247Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | One list of codes; STR-2's server check uses it |
## Notes
STR-2 must add these codes to ERROR_CODES when it adds the server-side notes check.
- 2026-12-15: review of STR-2 round 1 notes STR-2 makes the notes codes come from the one list in lib/shared/errors.ts. Confirm and close at the batch stop.
- 2026-12-16: the batch review of batch one confirms this is met by STR-2. Close at the founder's merge.
