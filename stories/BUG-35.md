# BUG-35: Dead code: serviceKinds, isErrorCode and two unreachable branches
Severity: low
Category: prd
Requirements: none
Visible: no
Product: no
Files: lib/services/index.ts, lib/shared/errors.ts, lib/songs/get-song.ts
## What
serviceKinds and isErrorCode are never called. The no-lyrics and no-audio branches in get-song.ts serve only rows that a locked STR-2 test inserts.
Found by the batch review of batch one (.pod/reports/one-batch-review-20261216T162208Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | Unused code is removed or used |
## Notes
Harmless; set aside by the batch review.
