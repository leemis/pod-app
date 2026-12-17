# BUG-41: Spec tree does not list app/@appbar/
Severity: low
Category: prd
Requirements: none
Visible: no
Product: no
Files: docs/spec.md
## What
BUG-16 added the app/@appbar/ parallel-route slot. The code tree in docs/spec.md does not list it; rule 10 flags only new top-level and lib/ folders.
Found by review of BUG-16 (.pod/reports/BUG-16-review-20261216T200453Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The spec tree lists app/@appbar/ with one line |
## Notes
Spec drift for the spec role to update.
