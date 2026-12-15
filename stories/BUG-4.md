# BUG-4: Rule 23 sets a maxDuration that is already the default
Severity: low
Category: prd
Requirements: REQ-7
Visible: no
Product: no
Files: rules/nextjs.md
## What
Rule 23 sets maxDuration = 300 on route handlers, but Vercel's documented default is already 300 seconds on every plan, so the rule changes nothing.
Found by spec-check round 4 (.pod/reports/product-spec-check-20261215T144929Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| Read the corrected text | works | The spec or rule says what the fix below says |
## Notes
Fix: remove the rule.
