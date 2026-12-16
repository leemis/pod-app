# BUG-32: Audio store catch returns null without logging
Severity: low
Category: prd
Requirements: REQ-6, REQ-11
Visible: no
Product: no
Files: lib/services/audio-store.ts
## What
The audio store's catch block returns null without logging through lib/log.ts, bending rule 29 the same way as BUG-15. No story review reported it.
Found by the batch review of batch one (.pod/reports/one-batch-review-20261216T162208Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A failed store call is logged as one event |
## Notes
Fix with BUG-15.
