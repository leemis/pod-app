# BUG-43: Stage test does not check the last hold
Severity: low
Category: test
Requirements: REQ-7
Visible: no
Product: no
Files: tests/e2e/progress-stages.spec.ts
## What
tests/e2e/progress-stages.spec.ts checks that the four stages are announced in order at least 1.2 s apart, but not that "Recording the song" is held before the song page opens, and it accepts holds shorter than the 1.5 s the founder asked for.
Found by review of BUG-30 (.pod/reports/BUG-30-review-20261217T024759Z.md).
## Out of scope
The hold length.
## Test matrix
| Case | Kind | Expected |
| Make a song | works | The last stage is held before the song page opens; each hold is at least 1.5 s |
## Notes
Locked test file: add through Test-change (adding only needs Why:).
