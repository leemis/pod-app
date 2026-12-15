role: spec-check
story: product
provider: claude
model: claude-opus-5-5
effort: high
sandbox: read
started: 2026-12-15T14:49:30Z
finished: 2026-12-15T14:51:56Z
exit: 0
tokens: input=14 cached=256879 cache_write=88475 output=13672
turns: 23
cost_usd: 1.04
verdict: changes
commits:
tests:
screenshots:
---
This is the check after the pick: Simple, on Next.js and Vercel. The policy/rules folder does not exist, so I used the project's rules/nextjs.md. All eight round-3 findings are fixed. The diagram, code structure, production practices, CI table and STR-0 baseline meet the guides. Every price has a source or is labelled an estimate. I opened these sources on 2026-12-15 and they match the spec: S5, S17, S27, S35 (names Zod), S36, S37 and S38 (react-server resolves to empty.js).

1. Rule 11 in rules/nextjs.md. Severity: low. Category: prd. S37 supports lower-case names only. "Words are joined by hyphens" has no source. Fix: drop that clause or cite a dated source.
2. Rule 23. Severity: low. Category: prd. S5 says 300 s is already the default on every plan, so `maxDuration = 300` changes nothing. Fix: remove the rule.
3. Code structure: `api/dev/audio/[name]/route.ts`, against rules 1 and 2. Severity: low. Category: test. Rule 1 says every app/ file calls a lib/songs function. Rule 2 bars app/ from importing lib/services. No lib/songs function serves local audio, so the route cannot follow both rules. Fix: name that function in the tree's lib/songs line.
4. Assumptions: the order of steps when a song is deleted. Severity: low. Category: core-flow. The audio is deleted before the record. If deleting the record then fails, the song has lost its audio, which breaks REQ-14 AC7 ("the song is unchanged"). Workaround: press Delete again. Fix: delete the record first, then the audio. If the audio delete fails, log it; Blob's 91-day expiry removes the file.
