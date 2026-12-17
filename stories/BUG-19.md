# BUG-19: README overstates what the swear-always fake marker shows
Severity: low
Category: test
Requirements: REQ-5, REQ-11
Visible: no
Product: no
Files: README.md
## What
README.md line 26 says notes starting with [fake-lyrics:swear-always] show the failure message. The make form only shows a message for no_takeaways; the REQ-11 AC2 message arrives in STR-6.
Found by review of STR-3 round 1 (.pod/reports/STR-3-review-20261216T012347Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The README describes what actually happens, or STR-6 makes it true |
## Notes
Reviewer label: fix, low.
