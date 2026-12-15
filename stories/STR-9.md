# STR-9: Drop a Word or PDF document
Requirements: REQ-2, REQ-12
Visible: yes
Product: yes
Files: lib/documents/*.ts, components/drop-area.tsx, package.json, package-lock.json, tests/fixtures/*, tests/unit/*, tests/e2e/*
## What
The drop area now also reads .docx files (with mammoth) and .pdf files (with PDF.js) in the browser. Their text fills the text box exactly as a .txt does in STR-8 ([document added](../docs/mockup.html#maker-make-file)). A scanned PDF with no text layer shows "We couldn't find any text in that file. If it's a scan, paste the text instead." ([file can't be read](../docs/mockup.html#maker-file-error)).
## Out of scope
Reading text from images (OCR). Other formats such as .doc, .rtf or .pages (PRD lists four types).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Drop a .docx with headings and bullets | works | its text, in order, fills the text box |
| Drop a three-page text PDF | works | text from all pages fills the text box |
| Drop an image-only PDF | fails properly | no-text message; text box unchanged |
| Drop a corrupt .docx (renamed .zip) | fails properly | no-text message; text box unchanged |
| A password-protected PDF | edge | no-text message; text box unchanged |
| Upper-case extension `.PDF` | edge | read like `.pdf` |
| Large PDF while reading | edge | "Reading {name}…" shown and **Make my song** disabled until done |
## Notes
- PDF.js and mammoth are imported only in `lib/documents/` (rule 5).
- Whether a corrupt or locked file shows the no-text message is a reading of REQ-2 AC6; the PRD has no other message for unreadable files.
