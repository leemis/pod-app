# BUG-20: No test that the unclean-lyrics rewrite happens exactly once
Severity: low
Category: test
Requirements: REQ-5
Visible: no
Product: no
Files: tests/api/lyrics.test.ts
## What
No test checks that only one rewrite is attempted, so code that retried several times would also pass. lib/songs/lyrics.ts does exactly one rewrite today.
Found by review of STR-3 round 1 (.pod/reports/STR-3-review-20261216T012347Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A test asserts the text model is called exactly twice when the first lyrics are unclean |
## Notes
Set aside by review; locked test file, so add through the Test-change process (adding only needs Why:).
