# BUG-36: The 416 reply is built outside _respond.ts
Severity: low
Category: prd
Requirements: none
Visible: no
Product: no
Files: app/api/dev/audio/[name]/route.ts
## What
The local audio route builds its 416 (range not satisfiable) reply itself rather than through app/api/_respond.ts (rule 27). Local-only route.
Found by the batch review of batch one (.pod/reports/one-batch-review-20261216T162208Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The reply goes through _respond.ts |
## Notes
Set aside by the batch review.
