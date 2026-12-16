# BUG-38: npm run dev appends agent instructions to AGENTS.md
Severity: medium
Category: prd
Requirements: none (baseline)
Visible: no
Product: no
Files: next.config.ts, AGENTS.md, README.md
## What
Next.js 16.5.1 appends its own agent instructions to AGENTS.md when npm run dev starts, and tells agents to commit them. AGENTS.md is a protected kit file, so a story that commits it would fail the batch's protected-path check. Workaround: git checkout AGENTS.md after running dev.
Found by batch QA of batch one (.pod/reports/one-qa-20261216T163124Z.md), defect D2. Founder to decide.
## Out of scope
Any other Next.js setting.
## Test matrix
| Case | Kind | Expected |
| Run npm run dev on a clean tree | works | git status stays clean |
## Notes
Options: turn the Next.js agent-instructions feature off in next.config.ts, or point it at a file that is not a kit path. The founder picks.
