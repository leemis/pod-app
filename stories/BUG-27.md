# BUG-27: Missing space before genre= in the song page
Severity: low
Category: core-flow
Requirements: REQ-8
Visible: no
Product: no
Files: app/s/[code]/page.tsx
## What
app/s/[code]/page.tsx line 50 has no space before genre=. It still parses; formatting only.
Found by review of STR-4 round 1 (.pod/reports/STR-4-review-20261216T143115Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The attribute list reads normally |
## Notes
Set aside by review.
