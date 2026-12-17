# BUG-45: Song is saved before the last stage hold ends
Severity: low
Category: prd
Requirements: REQ-7, REQ-13
Visible: no
Product: no
Files: components/make-form.tsx
## What
With the 1.5 s stage hold (BUG-30), the song is saved on the server before the progress screen finishes showing the last stage. Closing the tab during that last hold leaves a saved song the maker never saw. The window is about 1.5 s with the real services; the harm is one unlisted song that expires after 90 days.
Found by the batch review of batch one, round 2 (.pod/reports/one-batch-review-20261217T030935Z.md).
## Out of scope
The hold itself.
## Test matrix
| Case | Kind | Expected |
| Close the tab during the last stage hold | edge | Either no song is saved, or the behaviour is documented as accepted |
## Notes
Set aside by the batch review.
