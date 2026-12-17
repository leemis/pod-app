# BUG-53: A file dropped just outside the drop area replaces the page
Severity: low
Category: core-flow
Workaround: drop the file on the drop area, or use Choose file.
Requirements: REQ-2
Visible: no
Product: no
Files: components/drop-area.tsx
## What
components/drop-area.tsx lines 74 to 83 handle drops on the area only. A file dropped just outside it is opened by the browser in place of the page, the browser's default, and typed notes are lost.
Found by review of STR-8 round 1 (.pod/reports/STR-8-review-20261217T223307Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A drop anywhere on the make page is ignored or handled, never navigates away |
## Notes
Set aside by review: REQ-2 and the story cover only drops on the area.
