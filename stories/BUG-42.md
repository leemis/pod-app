# BUG-42: Make form may stay disabled after Back then Forward mid-make
Severity: medium
Category: core-flow
Workaround: reload the make page.
Requirements: REQ-7
Visible: yes
Product: no
Files: components/make-form.tsx
## What
With Cache Components the make page stays alive when the visitor leaves during a make; the cleanup bumps the round counter, and the early return added for the stage queue (BUG-30 fix) then skips resetting the sending flag and the busy state, and on success skips clearing the notes and genre. Review of BUG-30 rated this over 70% likely from the code; QA could not reproduce it at 1280 or 390 (Forward to an earlier song page mid-make, Back, Make my song: the form was enabled and a new make started).
Found by review of BUG-30 (.pod/reports/BUG-30-review-20261217T024759Z.md); not reproduced by QA (.pod/reports/BUG-30-qa-20261217T025222Z.md).
## Out of scope
The stage hold itself.
## Test matrix
| Case | Kind | Expected |
| Leave mid-make, come back, press Make my song | fails properly | The form is enabled and a new make starts; notes cleared only after a success |
## Notes
Reset sending and busy on every exit path in make-form.tsx, including the early return.
