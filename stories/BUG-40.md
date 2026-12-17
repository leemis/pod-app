# BUG-40: App bar test does not check placement or the hidden phone icon
Severity: low
Category: test
Requirements: REQ-8, REQ-12
Visible: no
Product: no
Files: tests/e2e/song-appbar.spec.ts
## What
tests/e2e/song-appbar.spec.ts does not assert that Make your own sits at the right end of the bar, or that its icon is hidden at 390. The after screenshots show both are right.
Found by review of BUG-16 (.pod/reports/BUG-16-review-20261216T200453Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The test asserts both |
## Notes
Locked test file: add through Test-change (adding only needs Why:).
