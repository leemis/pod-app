# BUG-37: Local database command fails on a fresh clone
Severity: medium
Category: core-flow
Workaround: mkdir .tmp before npm run db:local, and start PGlite with --max-connections=10.
Requirements: none (baseline)
Visible: no
Product: no
Files: package.json, scripts/, README.md
## What
On a fresh clone, following the README, npm run db:local fails with ENOENT because .tmp/ does not exist. After creating it by hand the server allows one connection, so song pages error with ECONNRESET and a make fails silently.
Found by batch QA of batch one (.pod/reports/one-qa-20261216T163124Z.md), defect D1.
## Out of scope
The test database setup in checks/test, which works.
## Test matrix
| Case | Kind | Expected |
| Fresh clone, README steps in order | works | db:local starts, songs make and open |
## Notes
Create .tmp/ in the db:local script and pass --max-connections=10; update the README.
