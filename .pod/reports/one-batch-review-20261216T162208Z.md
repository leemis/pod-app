role: batch-review
story: one
provider: claude
model: claude-fable-5-2
effort: high
sandbox: read
started: 2026-12-16T16:22:15Z
finished: 2026-12-16T16:30:22Z
exit: 0
tokens: input=22 cached=1687990 cache_write=279934 output=48708
turns: 52
cost_usd: 6.77
verdict: pass
commits:
tests:
screenshots:
---
I read the whole batch diff (STR-0 to STR-5) against the trusted stories, rules, PRD and mockup, plus every story review and QA report. I ran no tests (read-only). `node_modules` is absent, so the SDK call shapes rest on CI's type check.

There is no critical or high `fix` finding and no invalid locked-test change, so the verdict is pass.

Checks met:
- **Order:** each story's `Tests:` commit comes before its code commit.
- **Protected files:** no kit file, workflow, agent configuration or `release.config` changed, and `Full tests on:` is not in the diff (it reads `GitHub`).
- **Data:** there is one additive migration and nothing to undo.
- **Accounts:** no path lets one browser read or change another's data. The maker id never leaves `getSong`, and `isMaker` is the only comparison.
- **Leftovers:** no secrets or debug code.

test-change: 3d5316a valid. It swaps one 16-character fixture for another; no assertion changes, and the fake-in-production refusal throws before `CRON_SECRET` is read.
test-change: ca8950b valid. The title and brand checks remain; keeping the old h1 would break STR-1's mockup heading.
test-change: af14525 valid. Next.js's route announcer cannot be removed by app code, and the locator stays strict for every alert the app renders, including STR-4's player alert.
test-change: cec4664 valid. One request and one code matching the URL are still required, and the line match is now anchored. The stated cause is unproven, but the failure was in the test's reading of the body, not in app code.

Founder findings

1. STR-0. checks/test:1, checks/lint:1, checks/types:1. The three check scripts are filled in as the story asks. The Node check accepts any 24.x while `package.json` needs 24.15 or later. `checks/test` would reuse a stale database server already on port 5433. Label: founder. Recommendation: approve.
Severity: low
Category: deploy

2. STR-0. .github/dependabot.yml:1. New file under `.github/`: weekly npm updates. Dependabot branches also get Vercel previews (BUG-8). Label: founder. Recommendation: approve.
Severity: low
Category: deploy

3. STR-0. .gitleaks.toml:7-13. The file is exactly the allowlist the founder approved, but it is not a protected path, so a later story could widen it unseen. Under 30% likely to hide a secret. Label: founder. Recommendation: protect it in a Kit-change PR.
Severity: low
Category: security

4. STR-0. tests/unit/config.test.ts:23 (3d5316a). The story review asked the founder to confirm its "valid" ruling, and no confirmation is recorded. With the allowlist in place the old line would also pass, so either ruling is safe. Label: founder. Recommendation: confirm valid.
Severity: low
Category: test

5. STR-0, STR-1. tests/e2e/baseline.spec.ts:7 (ca8950b). An STR-0 test contradicted STR-1's heading. AGENTS.md sends that to the founder as `blocked`, but it was handled as a test change. The outcome is right. Label: founder. Recommendation: confirm.
Severity: low
Category: test

6. No story. docs/prd.md:37-38. The batch adds two lines recording founder decisions (the allowlist, and "Build with the fake"). They become PRD text on merge. Label: founder. Recommendation: confirm the wording.
Severity: low
Category: prd

Fix findings (medium and low, for the backlog)

7. STR-0. drizzle/0000_create_songs.sql:1. Rule 14 wants one folder per migration and the layout is flat (BUG-7). It is still open and waits on the founder's choice. Label: fix. Reason: the rule is certainly not met, which is over the 30% bar for migrations.
Severity: medium
Category: prd

8. STR-5. components/make-form.tsx:22, :99. Leaving inside the app mid-make still saves the song and pulls the maker to it (BUG-28). Unfixed. Label: fix. Reason: QA reproduced it.
Severity: medium
Category: prd

9. STR-2, STR-4, STR-5. components/make-form.tsx:35, lib/services/audio-store.ts:62. Rule 29 is bent in three stories: BUG-15 is unfixed, and the audio store's catch returns null without logging, which no review reported. Label: fix. Reason: broken rule.
Severity: low
Category: prd

10. STR-1, STR-3. tests/e2e/make-page.spec.ts:68 (BUG-12) and README.md:26 (BUG-19). Both were labelled fix by their story reviews and are unchanged in the diff. Label: fix.
Severity: low
Category: test

Set aside

11. STR-2, STR-3, STR-4, STR-5. components/make-form.tsx:105. At the end of this batch, every failed make except `no_takeaways` closes the progress screen with no message. Reason: STR-6 owns the messages. Recommendation: build STR-6 before any demo.
Severity: medium
Category: core-flow
Workaround: press Make my song again.

12. STR-4, STR-5. lib/services/music.ts:60, app/api/songs/route.ts:16, vercel.json:1. Nothing has run on Vercel yet. Two behaviours are proven only under `next start`: the fake's fixture being bundled (BUG-23), and a closed tab stopping the make. If the fixture is missing, every Preview make fails, and finding 11 makes that silent. Reason: each is under 70% likely. Recommendation: make one song on the `batch/one` preview before merging.
Severity: high
Category: deploy

13. STR-0, STR-4, STR-5. lib/db/client.ts:12. The pool has no `error` listener (BUG-11). Makes now run for minutes, so a crash would kill one in flight. Reason: under 70% likely. Recommendation: fix before release.
Severity: medium
Category: prd

14. STR-2, STR-3. lib/songs/takeaways.ts:41, lib/songs/lyrics.ts. Both stories fail the song outright when a real reply breaks a limit (BUG-22 covers lyrics only). A name on the word list fails every time. Reason: no real-model data yet.
Severity: low
Category: core-flow
Workaround: make the song again, or reword the notes.

15. STR-2 to STR-5. lib/services/text-model.ts, lib/services/music.ts. The real Claude and Eleven Music calls are never run. REQ-4 AC2 and AC4, REQ-5 AC1, AC2 and AC4, REQ-6 and REQ-7 AC5 have no test. Reason: the founder decided this on 2026-12-16; it is owed before release.
Severity: medium
Category: test

16. STR-2, STR-4. tests/e2e/song-player.spec.ts, tests/e2e/song-page.spec.ts. REQ-12 AC3 contrast is untested for the player, both alerts, the not-found page and dark mode. Reason: the tokens are built for AA.
Severity: low
Category: test

17. STR-2, STR-4. proxy.ts:2, lib/songs/get-song.ts:3. STR-4 made `get-song.ts` import `lib/services`, so the proxy now loads all three service SDKs on every song link, on top of its second database read (BUG-17). Reason: tests pass; the cost is start-up time.
Severity: low
Category: prd

18. STR-0, STR-2, STR-4. tests/unit/seed.test.ts:25. Each story made `npm run seed` slower, and the locked test now times out on a slow machine (BUG-31). Reason: CI passes. If CI starts failing, this becomes high.
Severity: low
Category: test

19. STR-0, STR-3, STR-4. lib/services/index.ts:17, lib/shared/errors.ts:43, lib/songs/get-song.ts:46-47. `serviceKinds` and `isErrorCode` are never called. The "no lyrics" and "no audio" branches serve only rows that a locked STR-2 test inserts. Reason: harmless.
Severity: low
Category: prd

20. STR-4. app/api/dev/audio/[name]/route.ts:36. The 416 reply is built outside `_respond.ts` (rule 27). Reason: local-only route.
Severity: low
Category: prd

21. STR-4, STR-5. lib/songs/make-song.ts:107-111. Orphaned MP3s (BUG-25, BUG-29) do not add up to harm. Reason: random names, never linked, gone in 91 days.
Severity: low
Category: prd

Backlog notes: BUG-14 and BUG-10 are met by this diff and can close. BUG-16, BUG-26, BUG-27 and BUG-30 are unchanged.
