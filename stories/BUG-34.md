# BUG-34: The song-link proxy loads all three service SDKs
Severity: low
Category: prd
Requirements: REQ-8
Visible: no
Product: no
Files: proxy.ts, lib/songs/get-song.ts
## What
STR-4 made lib/songs/get-song.ts import lib/services, so the proxy that checks a song link now loads the Anthropic, ElevenLabs and Blob SDKs on every song page view, on top of its second database read (BUG-17). The cost is start-up time.
Found by the batch review of batch one (.pod/reports/one-batch-review-20261216T162208Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The link check imports only what it needs |
## Notes
Fix with BUG-17.
