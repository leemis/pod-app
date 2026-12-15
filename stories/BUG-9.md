# BUG-9: Lint and skip rows are tested through shortcuts
Severity: low
Category: test
Requirements: none (baseline)
Visible: no
Product: no
Files: tests/unit/lint-rules.test.ts, tests/unit/checks-test.test.ts
## What
Matrix rows 7 and 8 of STR-0 are tested by running ESLint and check-structure directly, and the skip rule by the --plan flag, rather than by running bash checks/lint and a real checks/test run.
Found by review of STR-0 round 1 (.pod/reports/STR-0-review-20261215T162003Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| After the fix | works | The two rows are exercised through the real scripts |
## Notes
Set aside by review: same decision and message as the real path.
