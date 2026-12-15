role: spec-check
story: product
provider: claude
model: claude-opus-5-5
effort: high
sandbox: read
started: 2026-12-15T04:21:43Z
finished: 2026-12-15T04:25:10Z
exit: 0
tokens: input=18 cached=428085 cache_write=99056 output=18407
turns: 29
cost_usd: 1.27
verdict: changes
commits:
tests:
screenshots:
---
This check ran before the tier pick. There is no `rules/` folder yet. I opened every source; the prices and Vercel limits match. I would remove nothing beyond what these fixes change.

1. All tiers, capacity. Severity: medium. Category: prd. Eleven Music runs 2 jobs at once on the Starter to Pro plans and 5 on Scale (ElevenLabs, "Eleven Music Model-Specific Terms", Exhibit A, elevenlabs.io/eleven-music-model-specific-terms, accessed 2026-12-14). So "20–50" and "hundreds being made at once" are wrong. A third maker at the same moment puts REQ-7 AC5 at risk. Fix: state this limit in every tier and cite it.

2. Recommendation. Severity: medium. Category: prd. When songs wait on the music service, the trigger says move to Complex, but the spec says Complex has the same limit. Fix: drop that condition from the Complex trigger and from Simple's "outgrown" line. A larger ElevenLabs plan fixes it.

3. Where it runs. Severity: high. Category: core-flow. "Fits Hobby" fails at the spec's own expected use. 1,000 songs a month kept 90 days is about 3,000 songs, well over Hobby's 1 GB of Blob storage. Vercel then blocks Blob for 30 days [S8]. Also, music_v2_5 defaults to 192 kbps MP3, about 1.5 MB a song [S2]. Fix: say Pro is needed at expected use, and state the bitrate behind "1 MB".

4. Complex, Redis page cache. Severity: critical. Category: security. Nothing clears cached song pages when a song is deleted or expires (REQ-14 AC5, REQ-13 AC3). Fix: say Library clears them, or drop the page cache.
