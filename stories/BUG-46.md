# BUG-46: The same logic is written more than once
Severity: low
Category: prd
Requirements: none
Visible: no
Product: no
Files: app/layout.tsx, app/not-found.tsx, components/icon.tsx, checks/test, checks/lint, checks/types, lib/songs/takeaways.ts, lib/songs/lyrics.ts, tests/e2e/*.spec.ts
## What
The note icon is written three times (layout, not-found, icon component); use_node_24 is repeated in all three check scripts; the one-line string schema appears in takeaways.ts and lyrics.ts; the contrast helper is copied into four e2e specs. No wrong behaviour.
Found by the batch review of batch one, round 2 (.pod/reports/one-batch-review-20261217T030935Z.md).
## Out of scope
Any behaviour change.
## Test matrix
| Case | Kind | Expected |
| After the cleanup | works | Every test still passes; each piece of logic lives in one place |
## Notes
Set aside by the batch review as taste. checks/* are founder-owned scripts.
