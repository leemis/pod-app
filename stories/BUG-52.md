# BUG-52: A UTF-16 text file is decoded as UTF-8 and fills the box with garbage
Severity: low
Category: prd
Requirements: REQ-2
Visible: yes
Product: no
Files: lib/documents/read-document.ts
## What
lib/documents/read-document.ts line 51 decodes every .txt as UTF-8. A UTF-16 file, as older Notepad saved "Unicode" text, comes out as garbage in the notes box. The maker can see it and replace the text.
Found by review of STR-8 round 1 (.pod/reports/STR-8-review-20261217T223307Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A UTF-16 .txt with a byte-order mark is decoded as its text |
## Notes
Set aside by review as rare today.
