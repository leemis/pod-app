# BUG-25: An uploaded MP3 is orphaned if the song insert fails
Severity: low
Category: data
Requirements: REQ-13
Visible: no
Product: no
Files: lib/songs/make-song.ts
## What
If the database insert fails after the MP3 upload, the file stays in the audio store with no song. Its address is never shared and Blob's 91-day expiry removes it.
Found by review of STR-4 round 1 (.pod/reports/STR-4-review-20261216T143115Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A failed insert deletes the uploaded file, or the upload happens after the insert |
## Notes
Set aside by review as rare.
