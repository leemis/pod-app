# BUG-49: Clipboard write runs one microtask after the Copy link click
Severity: low
Category: core-flow
Workaround: copy the link from the selected read-only field.
Requirements: REQ-8
Visible: no
Product: no
Files: components/copy-link.tsx
## What
components/copy-link.tsx lines 39 to 40 write to the clipboard one microtask after the click. A browser that ties clipboard access strictly to the click could refuse the write; the maker then gets the selected-link fallback field instead of the "Link copied" toast.
Found by review of STR-7 round 1 (.pod/reports/STR-7-review-20261217T211930Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The clipboard write starts synchronously inside the click handler |
## Notes
Set aside by review as under 70% likely: the microtask still runs inside the click.
