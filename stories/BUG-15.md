# BUG-15: Make form swallows a failed request without a log
Severity: low
Category: core-flow
Requirements: REQ-11
Visible: no
Product: no
Files: components/make-form.tsx
## What
The catch block in components/make-form.tsx returns { error: null }. It neither rethrows, throws a SongError, nor logs through lib/log.ts (rule 29), so a failed request leaves no trace.
Found by review of STR-2 round 1 (.pod/reports/STR-2-review-20261216T003749Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A failed request is logged through lib/log.ts or surfaced as a SongError |
## Notes
Reviewer label: fix, low.
