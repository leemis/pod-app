# BUG-54: Drop hint and refusal message name .docx and .pdf before STR-9 lands
Severity: low
Category: prd
Requirements: REQ-2
Visible: yes
Product: no
Files: components/drop-area.tsx, lib/shared/messages.ts
## What
The drop area's hint and the refusal message in lib/shared/messages.ts line 31 both name .docx and .pdf, which the STR-8 build refuses. Harmless once STR-9 adds those types in the same batch; it would mislead only if the batch shipped without STR-9.
Found by review of STR-8 round 1 (.pod/reports/STR-8-review-20261217T223307Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The hint and message name only the types the app accepts |
## Notes
Set aside by review. Met by STR-9 when it merges into batch/two.
