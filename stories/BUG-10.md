# BUG-10: Fakes and the dev audio route are named in STR-0 but not built
Severity: low
Category: prd
Requirements: REQ-13
Visible: no
Product: no
Files: lib/services/index.ts, app/api/dev/audio/[name]/route.ts, stories/STR-0.md
## What
STR-0's text says the service fakes and app/api/dev/audio/[name]/route.ts exist after it, but neither is in its Files: and neither was built; STR-2 and STR-4 own them and BUG-5 is open.
Found by review of STR-0 round 1 (.pod/reports/STR-0-review-20261215T162003Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | STR-2 and STR-4 deliver them, or STR-0's text is corrected |
## Notes
Set aside by review; no action until STR-2.
- 2026-12-16: the batch review of batch one confirms STR-2 and STR-4 delivered these. Close at the founder's merge.
