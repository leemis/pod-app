# BUG-13: Genre-only error is not announced to screen readers
Severity: low
Category: prd
Requirements: REQ-3, REQ-12
Visible: yes
Product: no
Files: components/genre-tiles.tsx, components/make-form.tsx
## What
When only the genre is missing, the error text has no live region and focus stays on the button, so a screen reader does not announce it. REQ-12 asks for keyboard, touch and contrast, not announcements; the markup matches the mockup.
Found by review of STR-1 round 1 (.pod/reports/STR-1-review-20261215T194247Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The genre error is announced (role=alert or aria-live) or focus moves to it |
## Notes
Set aside by review as under the 70% bar.
