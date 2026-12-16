# BUG-6: Delete removes the audio before the record
Severity: low
Category: core-flow
Workaround: press Delete again.
Requirements: REQ-14
Visible: no
Product: no
Files: docs/spec.md
## What
The assumptions say a delete removes the audio first, then the record. If the record delete then fails, the song has lost its audio, which breaks REQ-14 AC7 (the song is unchanged on failure). Workaround: press Delete again.
Found by spec-check round 4 (.pod/reports/product-spec-check-20261215T144929Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| Read the corrected text | works | The spec or rule says what the fix below says |
## Notes
Fix: delete the record first, then the audio; if the audio delete fails, log it and let Blob's 91-day expiry remove the file.
