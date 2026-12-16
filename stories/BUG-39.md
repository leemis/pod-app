# BUG-39: App bar slot may render Make your own on the not-found page
Severity: low
Category: visual
Requirements: REQ-8, REQ-11
Visible: yes
Product: no
Files: app/@appbar/s/[code]/page.tsx
## What
The app bar slot renders the Make your own link for every /s/<code>, including unknown codes. Next.js wraps only the children slot in the not-found boundary, so the not-found page could show a second Make your own in the app bar. The e2e tests for the not-found page pass, so it does not happen today.
Found by review of BUG-16 (.pod/reports/BUG-16-review-20261216T200453Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The not-found page has only its body Make your own |
## Notes
Set aside by review; QA looked at /s/doesnotexist.
