# BUG-22: Lyric line and label limits can fail a song with no retry
Severity: low
Category: core-flow
Workaround: make the song again.
Requirements: REQ-5, REQ-11
Visible: no
Product: no
Files: lib/songs/lyrics.ts
## What
lib/songs/lyrics.ts enforces 120-character lines and 30-character labels, which the story does not ask for. A real Claude reply that breaks one, or keeps a listed word such as a name, fails the song with no retry. Workaround: make the song again.
Found by review of STR-3 round 1 (.pod/reports/STR-3-review-20261216T012347Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | An over-long line or label is retried once or trimmed rather than failing the song |
## Notes
Set aside by review as under 70% likely.
