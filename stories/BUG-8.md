# BUG-8: Dependabot branches get Vercel previews
Severity: medium
Category: deploy
Requirements: none (baseline)
Visible: no
Product: no
Files: vercel.json
## What
vercel.json keeps only story/** from deploying, so Dependabot branches get Vercel previews, each with its own Neon database branch. The spec keeps previews to main and batch/* to stay inside Neon's free limit of 10 branches. Workaround: delete stale Neon branches by hand.
Found by review of STR-0 round 1 (.pod/reports/STR-0-review-20261215T162003Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | A Dependabot branch gets no preview |
## Notes
Add "dependabot/**": false to git.deploymentEnabled in vercel.json.
