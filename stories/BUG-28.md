# BUG-28: Leaving inside the app does not cancel a make in progress
Severity: medium
Category: prd
Requirements: REQ-7, REQ-13
Visible: yes
Product: no
Files: components/make-form.tsx
## What
The make's fetch has no abort signal. If the maker leaves inside the app while a song is being made, for example by pressing Back after arriving from a song page, Cache Components keeps the make running: the song is saved and router.push then takes the maker to it. The PRD assumes a song is not made if the maker leaves before it is ready. Leaving by closing the tab or reloading already cancels it.
Found by review of STR-5 round 1 (.pod/reports/STR-5-review-20261216T152226Z.md).
## Out of scope
Anything beyond this one correction.
## Test matrix
| Case | Kind | Expected |
| Press Back inside the app while the progress screen shows | fails properly | No song is saved and the maker is not pushed to a song page |
## Notes
Reviewer label: fix, medium. Abort the fetch when the form is hidden or unmounted, and skip the push.
- 2026-12-16: the batch review (round 2) notes BUG-30's early return now also skips the push, so nobody gets the link and the maker cannot delete the song. Fix together with BUG-42.
