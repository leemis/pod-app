# STR-8: Drop a text or Markdown document
Requirements: REQ-2, REQ-1, REQ-11, REQ-13, REQ-12
Visible: yes
Product: yes
Files: components/make-form.tsx, components/drop-area.tsx, lib/documents/*.ts, lib/shared/messages.ts, lib/shared/limits.ts, tests/fixtures/*, tests/unit/*, tests/e2e/*
## What
The make page gains the "Drop a document" area with **Choose file**. Dropping or choosing a .txt or .md file reads it in the browser; its text replaces the text box, and the area shows the file name with **Remove** ([document added](../docs/mockup.html#maker-make-file)). **Remove** clears the name and the text box. While reading, the area shows "Reading {file name}…" and **Make my song** is disabled ([reading](../docs/mockup.html#maker-make-reading)).
Errors leave the text box unchanged ([file can't be read](../docs/mockup.html#maker-file-error)):
- Other types: "We can't read .{ext} files. Use a .txt, .md, .docx or .pdf file."
- Over 10 MB: "That file is over 10 MB. Try a smaller file, or paste the text instead."
- No text: "We couldn't find any text in that file. If it's a scan, paste the text instead."
The extracted text goes through REQ-1's length checks. The file never reaches the server.
## Out of scope
.docx and .pdf (STR-9). Adding a file's text to existing notes (PRD: it replaces).
## Test matrix
| Case | Kind (works / fails properly / edge) | Expected |
| --- | --- | --- |
| Drop a 3 KB .md file | works | text box holds its text; name and **Remove** shown; counter updated |
| Choose the same file with **Choose file** | works | same result as dropping |
| **Remove** | works | name gone, text box empty |
| Drop a .png | fails properly | ".png" message; text box unchanged |
| Drop an 11 MB .txt | fails properly | 10 MB message; text box unchanged |
| Drop an empty or whitespace-only .txt | fails properly | no-text message; text box unchanged |
| A .txt of 150 characters, then **Make my song** | edge | REQ-1 AC3 message with "You have 150." |
| A file exactly 10 MB | edge | accepted |
| Server error after making from a file | edge | file name and text still shown (REQ-11 AC3) |
| Network log while making from a file | edge | no multipart or file upload; only notes text and genre are sent |
| Drop area by keyboard and touch at 390 | edge | **Choose file** reachable; 44 px |
## Notes
- `lib/documents/` is browser only (rule 5); no route calls `formData()`.
- Extend `tests/fixtures/` with the sample files.
