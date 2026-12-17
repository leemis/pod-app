# BUG-47: Make form catch blocks neither rethrow nor log
Severity: low
Category: core-flow
Workaround: none needed; the maker sees the REQ-11 message either way.
Requirements: REQ-11
Visible: no
Product: no
Files: components/make-form.tsx, lib/shared/stream-events.ts
## What
components/make-form.tsx lines 50 and 55 catch a failed request with `.catch(() => undefined)` and `catch { return { error: null } }`. Neither rethrows, throws a SongError or logs, which rule 29 asks for. lib/shared/stream-events.ts line 40 uses the same pattern. Both paths still end in a visible REQ-11 message, so nothing is hidden from the maker, but a client-side failure leaves no trace for a developer.
Found by review of STR-6 round 1 (.pod/reports/STR-6-review-20261217T200409Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A failed request is logged on the client, and the REQ-11 message still shows |
## Notes
Set aside by review: neither block is empty, and both lead to a visible message.
