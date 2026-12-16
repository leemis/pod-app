# BUG-29: MP3 orphaned when the maker leaves during the upload
Severity: low
Category: data
Requirements: REQ-13
Visible: no
Product: no
Files: lib/songs/make-song.ts
## What
If the maker leaves during the audio upload, stillWanted() throws after storeTrack, so the MP3 stays in Blob for 91 days with no song row. The window is short, the file name is random and unlinked, and the file expires.
Found by review of STR-5 round 1 (.pod/reports/STR-5-review-20261216T152226Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| Leave during the upload | fails properly | The uploaded file is deleted when the make is abandoned |
## Notes
Set aside by review. Related: BUG-25.
