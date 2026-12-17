# BUG-48: A malformed stream line shows the offline message instead of the server-error one
Severity: low
Category: prd
Requirements: REQ-11
Visible: no
Product: no
Files: lib/shared/stream-events.ts, components/make-form.tsx
## What
lib/shared/stream-events.ts line 58, read by components/make-form.tsx line 31, treats a stream line it cannot parse like a dropped connection, so the maker would see the AC1 message ("We can't reach the server…") rather than the AC2 server-error message. The server writes only typed encodeEvent lines, so this needs a server bug first.
Found by review of STR-6 round 1 (.pod/reports/STR-6-review-20261217T200409Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A malformed stream line shows the AC2 server-error message |
## Notes
Set aside by review as under 70% likely.
