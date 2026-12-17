# BUG-55: A file with no extension gets the message "We can't read . files"
Severity: low
Category: prd
Requirements: REQ-2
Visible: yes
Product: no
Files: lib/documents/read-document.ts, lib/shared/messages.ts
## What
lib/documents/read-document.ts lines 21 and 27 build the refusal message from the file's extension. A file named "notes" or "notes." has none, so the maker reads "We can't read . files. Use a .txt, .md, .docx or .pdf file." The message is wrong every time for such names.
Found by review of STR-8 round 1 (.pod/reports/STR-8-review-20261217T223307Z.md), finding 1, labelled fix at low severity; confirmed by STR-8 QA defect 1. Logged under the founder's policy of fixing only high and critical bugs.
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| Drop a file with no extension | error | A readable REQ-2 AC4 message that names no empty extension |
## Notes
Low by review; the founder fixes only high and critical.
