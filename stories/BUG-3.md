# BUG-3: Rule 11 cites no source for hyphenated names
Severity: low
Category: prd
Requirements: none
Visible: no
Product: no
Files: rules/nextjs.md
## What
Rule 11 says file names are lower-case with words joined by hyphens. The cited source supports lower-case only; the hyphen clause has no source.
Found by spec-check round 4 (.pod/reports/product-spec-check-20261215T144929Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| Read the corrected text | works | The spec or rule says what the fix below says |
## Notes
Fix: drop the hyphen clause or cite a dated source.
