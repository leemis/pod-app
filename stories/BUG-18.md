# BUG-18: Dependencies added outside Files without a stated reason
Severity: low
Category: deploy
Requirements: none
Visible: no
Product: no
Files: package.json, package-lock.json, stories/STR-2.md
## What
STR-2 changed package.json and package-lock.json (Anthropic SDK; zod becomes a runtime dependency) outside its Files, and the build report gave no reason. The story needs them and rule 32 holds.
Found by review of STR-2 round 1 (.pod/reports/STR-2-review-20261216T003749Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | Later stories list dependency files in Files when they change them |
## Notes
Set aside by review.
