# BUG-12: Make-page test checks the box top, not its bottom
Severity: low
Category: test
Requirements: REQ-1
Visible: no
Product: no
Files: tests/e2e/make-page.spec.ts
## What
In tests/e2e/make-page.spec.ts line 68, boxBottom reads the box's .y rather than .y + .height, so the "error is under the box" check passes even if the error is drawn over the box.
Found by review of STR-1 round 1 (.pod/reports/STR-1-review-20261215T194247Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The check compares against the box's bottom edge |
## Notes
Locked test file: fix through the Test-change process (adding the correct bound).
