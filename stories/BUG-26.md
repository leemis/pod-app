# BUG-26: Player focus falls to the page body when controls change
Severity: low
Category: prd
Requirements: REQ-8, REQ-12
Visible: no
Product: no
Files: components/audio-player.tsx
## What
When the audio-failed alert replaces the controls, or Try again disappears, keyboard focus falls to the page body. REQ-12 AC2 is still met.
Found by review of STR-4 round 1 (.pod/reports/STR-4-review-20261216T143115Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | Focus moves to the alert or back to the play button |
## Notes
Set aside by review.
