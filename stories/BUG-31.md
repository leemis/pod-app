# BUG-31: Seed unit test times out on a slow machine
Severity: medium
Category: test
Requirements: none (baseline)
Visible: no
Product: no
Files: tests/unit/seed.test.ts, scripts/seed.ts
## What
tests/unit/seed.test.ts "adds sample songs" timed out at 60 s during STR-5 QA, also when run alone; one npm run seed took 41 s on that machine. STR-5 does not touch the seed. Vitest 136/137 on QA's machine; CI and the builder's machine pass.
Found by QA of STR-5 round 1 (.pod/reports/STR-5-qa-20261216T152620Z.md).
## Out of scope
The seed's content.
## Test matrix
| Case | Kind | Expected |
| Run the seed test on a slow machine | edge | It passes within its timeout |
## Notes
Either speed up the seed (one connection, batched inserts) or raise that test's timeout. Locked test file: a timeout change goes through Test-change.
- 2026-12-16: batch QA reproduced it on a fresh clone (defect D3): the seed test timed out at 60 s, so checks/test stopped before the end-to-end tests. Raised to medium. Workaround: run npx playwright test separately.
