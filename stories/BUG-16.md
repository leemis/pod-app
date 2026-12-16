# BUG-16: Make your own sits in the page head, not the app bar
Severity: low
Category: visual
Requirements: REQ-8
Visible: yes
Product: no
Files: app/s/[code]/page.tsx, app/layout.tsx
## What
On the song page, Make your own is drawn in the page head. The mockup (section teammate-song) puts it in the app bar. The app bar is shared in app/layout.tsx, outside STR-2's Files.
Found by review of STR-2 round 1 (.pod/reports/STR-2-review-20261216T003749Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | Make your own is in the app bar as in the mockup |
## Notes
A mockup difference: the founder picks at the batch stop.
