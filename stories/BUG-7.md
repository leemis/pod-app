# BUG-7: Migrations are flat files, not one folder each
Severity: medium
Category: prd
Requirements: none (baseline)
Visible: no
Product: no
Files: drizzle/**, rules/nextjs.md, docs/spec.md, tests/api/migrations.test.ts
## What
drizzle-kit 0.31, the stable release, writes drizzle/0000_*.sql plus a shared meta/_journal.json. Rule 14 and the spec's folder tree want one folder per migration. tests/api/migrations.test.ts counts top-level .sql files, so a locked test is tied to the flat layout.
Found by review of STR-0 round 1 (.pod/reports/STR-0-review-20261215T162003Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The layout and rule 14 agree |
## Notes
Founder picked 2026-12-17: keep the flat layout ("Keep flat, fix rule"). The fix corrects rule 14 in rules/nextjs.md and the folder tree in docs/spec.md; no code, migration or test changes. Reviewer rated it over the 30% bar for migration findings.
