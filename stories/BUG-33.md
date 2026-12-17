# BUG-33: Contrast is untested for the player, alerts, not-found page and dark mode
Severity: low
Category: test
Requirements: REQ-12
Visible: no
Product: no
Files: tests/e2e/song-player.spec.ts, tests/e2e/song-page.spec.ts
## What
REQ-12 AC3 (AA contrast) has no test covering the player, both alerts, the not-found page or dark mode. The Clarity tokens are built for AA.
Found by the batch review of batch one (.pod/reports/one-batch-review-20261216T162208Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | An e2e check asserts contrast on those screens, light and dark |
## Notes
STR-15 (the screen-wide pass) is the natural home.
