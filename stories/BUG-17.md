# BUG-17: proxy.ts is outside the spec's folder tree
Severity: low
Category: core-flow
Requirements: REQ-8
Visible: no
Product: no
Files: proxy.ts, docs/spec.md
## What
STR-2 added a root proxy.ts so a missing song link gets a real 404 under Cache Components (the page would otherwise stream a 200 shell). It is outside Files and missing from the spec tree (rule 10), and costs a second database read per song page view.
Found by review of STR-2 round 1 (.pod/reports/STR-2-review-20261216T003749Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The spec tree lists proxy.ts, or the 404 is produced another way |
## Notes
Set aside by review; the build report gives the reason.
