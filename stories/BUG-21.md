# BUG-21: Swear-once test checks stored lyrics, not shown lyrics
Severity: low
Category: test
Requirements: REQ-5
Visible: no
Product: no
Files: tests/api/lyrics.test.ts
## What
The swear-once matrix row says the rewrite is stored and shown, but the test checks only that the rewrite is stored.
Found by review of STR-3 round 1 (.pod/reports/STR-3-review-20261216T012347Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The test also checks the rewritten lyrics are what the song page shows |
## Notes
Set aside by review; same path is covered by the Rock API test and e2e tests.
