# BUG-1: Teammate's own remix page has no Delete
Severity: low
Category: prd
Requirements: REQ-8, REQ-14
Visible: yes
Product: yes
Files: docs/prd.md, docs/mockup.html
## What
A teammate who makes a remix did so in their own browser, so by REQ-14 AC1 that song page should offer Delete. The mockup's `teammate-remix-song` section leaves Delete out, and the opening note says a teammate's page never has Delete.
Found by prd-check round 3 (.pod/reports/product-prd-check-20261215T040113Z.md).
## Out of scope
Any change to who may delete.
## Test matrix
| Case | Kind | Expected |
| Remix made in this browser | works | Delete shown on the remix's song page |
| Song made in another browser | works | No Delete |
## Notes
Fix: add Delete to `teammate-remix-song` and reword the note to "no Delete on songs made in another browser".
