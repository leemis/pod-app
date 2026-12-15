# BUG-5: Local audio route cannot follow rules 1 and 2
Severity: low
Category: test
Requirements: REQ-13
Visible: no
Product: no
Files: docs/spec.md, rules/nextjs.md
## What
The code tree lists api/dev/audio/[name]/route.ts for local audio. Rule 1 says every app/ file calls a lib/songs function and rule 2 bars app/ from importing lib/services, but no lib/songs function serves local audio.
Found by spec-check round 4 (.pod/reports/product-spec-check-20261215T144929Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| Read the corrected text | works | The spec or rule says what the fix below says |
## Notes
Fix: name the lib/songs function that serves local audio in the tree's lib/songs line.
