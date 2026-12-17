# BUG-50: Drop area sits above the notes in every state, but two mockup screens show it below
Severity: low
Category: visual
Requirements: REQ-2
Visible: yes
Product: no
Files: components/make-form.tsx, docs/mockup.html
## What
components/make-form.tsx line 178 puts the drop area above the notes box in every state. The mockup's #maker-make-empty and #maker-make-ready show it below the notes, while #maker-make-file and #maker-make-reading show it above, so the mockup contradicts itself. Below-notes order would also break the locked STR-1 and STR-6 keyboard tests. A mockup difference to raise at the batch stop.
Found by review of STR-8 round 1 (.pod/reports/STR-8-review-20261217T223307Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The mockup and the make page agree on where the drop area sits |
## Notes
Set aside by review; the founder settles the mockup difference at the batch stop.
