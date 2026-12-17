# BUG-44: First stage may not be read aloud by screen readers
Severity: low
Category: prd
Requirements: REQ-7, REQ-12
Visible: yes
Product: no
Files: components/progress-screen.tsx
## What
The status region mounts already holding "Reading your notes…" while focus moves to the heading. Some screen readers do not read a live region's first contents. The text and roles are right in the accessibility tree; not verified with a real screen reader.
Found by review of BUG-30 (.pod/reports/BUG-30-review-20261217T024759Z.md) and QA (.pod/reports/BUG-30-qa-20261217T025222Z.md).
## Out of scope
The stage hold.
## Test matrix
| Case | Kind | Expected |
| Make a song with NVDA, JAWS or VoiceOver | works | "Reading your notes" is read aloud |
## Notes
Mount the status region empty and set its text after a tick, or announce the first stage from the heading.
