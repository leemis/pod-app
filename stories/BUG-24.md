# BUG-24: ElevenLabs retries can outlast the request time limit
Severity: medium
Category: core-flow
Workaround: wait for the failure message and make the song again.
Requirements: REQ-6, REQ-7
Visible: no
Product: no
Files: lib/services/music.ts
## What
The real Eleven Music call uses the SDK default maxRetries 2 with its 240 s default timeout, which can outlast the route's 300 s maxDuration. The real call is not made until the keys arrive.
Found by review of STR-4 round 1 (.pod/reports/STR-4-review-20261216T143115Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A slow or failing music call ends with music_failed before the request limit |
## Notes
Cover in the deferred Eleven Music timing check before release: set an explicit timeout and retry budget under 300 s.
