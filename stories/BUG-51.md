# BUG-51: Try again during a file read can leave Make my song disabled
Severity: low
Category: core-flow
Workaround: choose any file again, or reload the page.
Requirements: REQ-2, REQ-11
Visible: no
Product: no
Files: components/drop-area.tsx, components/make-form.tsx
## What
components/drop-area.tsx lines 36 to 41 and components/make-form.tsx line 171: Try again still works while a file is being read. If a progress stage arrives, the drop area unmounts mid-read and onReadingChange(false) never fires, so after a failed make the Make my song button stays disabled.
Found by review of STR-8 round 1 (.pod/reports/STR-8-review-20261217T223307Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | Try again is disabled while a file is being read, or the read's end still re-enables the button |
## Notes
Set aside by review as well under 70% likely: it needs a failed make, a drop and Try again pressed during a read lasting milliseconds.
