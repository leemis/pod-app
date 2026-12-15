# BUG-2: "Current" chip overlaps the genre icon
Severity: low
Category: visual
Requirements: REQ-10
Visible: yes
Product: yes
Files: docs/mockup.html
## What
On the current-genre tile in the remix dialog (`teammate-remix-picker`, `teammate-remix-failed`, `teammate-remix-limit`) and on the parts sheet, the "Current" chip sits over the genre icon circle at 390 and 1280.
Found by prd-check round 3 (.pod/reports/product-prd-check-20261215T040113Z.md).
## Out of scope
Any other tile state.
## Test matrix
| Case | Kind | Expected |
| Remix dialog at 390 and 1280 | works | Chip and icon do not overlap |
## Notes
Fix: move the chip off the icon, or give the tile more room at the top.
