role: batch-review
story: one
provider: claude
model: claude-fable-5-2
effort: high
sandbox: read
started: 2026-12-17T03:09:42Z
finished: 2026-12-17T03:15:56Z
exit: 0
tokens: input=28 cached=1788825 cache_write=251382 output=36189
turns: 39
cost_usd: 5.83
verdict: pass
commits:
tests:
screenshots:
---
I read the whole batch diff (STR-0 to STR-5, BUG-16, BUG-30) against the trusted stories, rules, PRD and mockup, plus the review and QA reports. I ran no tests (read-only). There is no critical or high `fix` finding and no invalid locked-test change.

Checks met:
- **Order:** every `Tests:` commit comes before its code commit, including BUG-16 and BUG-30.
- **Protected files:** no kit file, workflow, agent configuration or `release.config` changed, and `docs/spec.md` is not in the diff.
- **Data:** one additive migration, nothing to undo.
- **Accounts:** no path lets one browser read or change another's data.
- **Leftovers:** no secrets, debug code or fixed-date tests.

test-change: 3d5316a valid. One 16-character fixture replaces another; no assertion changes.
test-change: ca8950b valid. The title and brand checks remain; the old h1 would break STR-1's mockup heading.
test-change: af14525 valid. App code cannot remove the route announcer; the locator stays strict for every app alert.
test-change: cec4664 valid. One request and one code matching the URL are still required; the line match is now anchored.
test-change: ec1cbad valid. Four 1.5 s holds exceed the 5 s default; only the six waits are loosened.

Founder findings

1. STR-0. checks/test:1, checks/lint:1, checks/types:1. The three check scripts are filled in as the story asks, unchanged since the first batch review. checks/test:60 names `chromium` outside `playwright.config.ts` (rule 38), which the install step needs. Label: founder. Recommendation: approve.
Severity: low
Category: deploy

2. STR-0. .github/dependabot.yml:1. New file under `.github/`: weekly npm updates (see BUG-8). Label: founder. Recommendation: approve.
Severity: low
Category: deploy

3. STR-0. .gitleaks.toml:7-13. Exactly the allowlist the founder approved, but the file is not a protected path. Under 30% likely to hide a secret. Label: founder. Recommendation: protect it in a Kit-change PR.
Severity: low
Category: security

4. No story. docs/prd.md:37-40. Four lines record founder decisions; two are new since the first batch review (fix "Both", and "Yes, 1.5 s"). stories/STR-0.md, STR-4.md and BUG-6.md carry matching notes. Label: founder. Recommendation: confirm the wording.
Severity: low
Category: prd

Fix findings (medium and low, for the backlog)

5. STR-2, STR-5, BUG-30. components/make-form.tsx:25, :78-81, :112. The make's fetch has no abort signal, so leaving inside the app mid-make still saves the song (BUG-28). BUG-30's early return now also skips the push, so nobody gets the link and the maker cannot delete the song. The PRD says that song is not made. Label: fix. Reason: certain from the code; the first batch review records BUG-28 as reproduced. BUG-28's text is out of date; fix it with BUG-42.
Severity: medium
Category: prd

6. STR-0. drizzle/0000_create_songs.sql:1. Rule 14 wants one folder per migration; the layout is flat (BUG-7), still waiting on the founder's choice. Label: fix. Reason: over the 30% bar for migrations.
Severity: medium
Category: prd

7. STR-2, STR-4. components/make-form.tsx:38, lib/services/audio-store.ts:62. Rule 29 is still bent in both places (BUG-15, BUG-32). Label: fix. Reason: broken rule.
Severity: low
Category: prd

8. STR-1, STR-3. tests/e2e/make-page.spec.ts:68 (BUG-12), README.md:26 (BUG-19). Both labelled fix by their story reviews and unchanged. Label: fix.
Severity: low
Category: test

Set aside

9. BUG-30. components/make-form.tsx:112. The same early return skips resetting the sending flag and busy state, so the form could stay disabled after leaving and returning (BUG-42). Reason: QA tried Forward then Back mid-make and the form was usable; under 70%.
Severity: medium
Category: core-flow
Workaround: reload the make page.

10. STR-5, BUG-30. components/make-form.tsx:111. The song is saved before the last stage hold ends, so closing the tab during the hold leaves a saved song the maker never saw. Reason: the window is about 1.5 s with real services, and the harm is one unlisted song that expires.
Severity: low
Category: prd

11. BUG-30. tests/e2e/progress-screen.spec.ts:165 and five other waits (ec1cbad). The story review ruled on 6000498, which is not in the batch; the commit was rewritten afterwards with four `Test-change: STR-n` trailers. Reason: the six edits and the `To pass as written:` text match what the review describes, and I ruled it valid above.
Severity: low
Category: test

12. STR-4, STR-5. lib/services/music.ts:60, app/api/songs/route.ts:16. Nothing has run on Vercel yet: the fake's fixture being bundled (BUG-23) and a closed tab stopping the make are proven only under `next start`. Reason: each is under 70% likely. Recommendation: make one song on the `batch/one` preview before merging.
Severity: high
Category: deploy

13. STR-2 to STR-5. components/make-form.tsx:129. Every failed make except `no_takeaways` closes the progress screen with no message. Reason: STR-6 owns the messages.
Severity: medium
Category: core-flow
Workaround: press Make my song again.

14. STR-0, STR-4, STR-5. lib/db/client.ts:12. The pool has no `error` listener (BUG-11), and makes now run for minutes. Reason: under 70% likely; fix before release.
Severity: medium
Category: prd

15. STR-2 to STR-5. lib/services/text-model.ts, lib/services/music.ts. The real Claude and Eleven Music calls are never run, so REQ-4 AC2 and AC4, REQ-5 AC1, AC2 and AC4, REQ-6 and REQ-7 AC5 have no test. Reason: the founder's 2026-12-16 decision; owed before release.
Severity: medium
Category: test

16. STR-0 to STR-5. app/layout.tsx:25-29, app/not-found.tsx:11-15, components/icon.tsx:5-11; checks/*; lib/songs/takeaways.ts:17-22, lib/songs/lyrics.ts:17-23. The same logic is written more than once: the note icon three times, `use_node_24` in all three check scripts, the one-line string schema twice, and the contrast helper in four e2e specs. Reason: no wrong behaviour; fixing it would be taste.
Severity: low
Category: prd

17. STR-0 to BUG-30. Unchanged backlog items with the reasons already recorded: BUG-17 and BUG-34 (proxy), BUG-22, BUG-25 and BUG-29 (orphaned MP3s), BUG-31 (seed test timeout, medium), BUG-33, BUG-35, BUG-36, BUG-39 to BUG-41, BUG-43, BUG-44. Reason: none adds up to new harm with BUG-16 or BUG-30. Severity and category as filed.
Severity: low
Category: prd

Backlog notes: BUG-16 and BUG-30 are met by this diff and can close, as can BUG-10 and BUG-14. BUG-37 and BUG-38 are unchanged; BUG-38 still needs the founder's choice.
