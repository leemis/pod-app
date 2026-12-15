# BUG-11: Lost database connection prints raw exception dumps
Severity: medium
Category: deploy
Requirements: none (baseline)
Visible: no
Product: no
Files: lib/db/client.ts, lib/log.ts, tests/api/health.test.ts
## What
Start the app with the database up, call /api/health, stop the database, call again. The 503 is right, but the pg Pool has no `error` listener, so an idle client's ECONNRESET prints two multi-line uncaughtException dumps that include the database host, port, user and name. The server recovers. Workaround: none needed; noisy logs only.
Found by QA of STR-0 round 1 (.pod/reports/STR-0-qa-20261215T162932Z.md).
## Out of scope
Any change to the health check's response.
## Test matrix
| Case | Kind | Expected |
| Database stops while the server runs | fails properly | One JSON log line through lib/log.ts; no raw dump, no connection details |
## Notes
Add a pool `error` listener in lib/db/client.ts that logs one event through lib/log.ts without the connection string.
