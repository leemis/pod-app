Chosen tier: Simple
Chosen stack: TypeScript, Next.js (App Router), Postgres on Neon, Vercel Blob; Claude for takeaways and lyrics; ElevenLabs Eleven Music for the track
Chosen host: Vercel

# Tech spec

First run: three architecture tiers to choose from. The engineering for the chosen tier, the stack rules and the Story 0 baseline are written after the founder picks.

## What the PRD asks for

- **Users**: anonymous makers and teammates. No accounts (Must-haves).
- **Data per song**: takeaways, lyrics, genre, time made, audio. Notes and documents are never stored (REQ-13 AC1). Songs last 90 days (REQ-13 AC3).
- **Targets**: 95% of songs ready within 2 minutes (REQ-7 AC5); at most 10 songs an hour per visitor (REQ-15); tracks of 50 to 70 seconds (REQ-6 AC1). The PRD gives no target for the number of users or songs.
- **Founder's words**: hosting is the founder's own Vercel account; no stack in mind, a recommendation was asked for.

## Choices that are the same in every tier

Each one is here because a requirement or a limit of Vercel or the music service calls for it.

- **Documents are read in the browser.** The file's text is pulled out on the user's device and put in the text box (REQ-2 AC3). The file itself never reaches the server, which keeps REQ-13 AC1 and avoids Vercel's 4.5 MB limit on a request [S5]; the PRD allows 10 MB files (REQ-2 AC2).
- **A visitor is one browser**, known by a random id in a signed cookie. It counts the 10 songs an hour (REQ-15) and decides who sees **Delete** (REQ-14 AC1).
- **Clean lyrics are checked in code** against a word list before the track is recorded; a failed check rewrites the lyrics once (REQ-5 AC5).
- **Expiry**: a song's link stops working 90 days after it was made, checked when the page is opened; a daily scheduled job then removes the record and the audio (REQ-13 AC3). Vercel's Hobby plan allows one run a day [S7].
- **Song pages carry a "do not index" tag** (REQ-8 AC2).
- **Song pages are built on each request and never cached**, so a deleted or expired song is gone for everyone at once (REQ-14 AC5, REQ-13 AC3).
- **The music plan sets how many songs record at once**: 2 on ElevenLabs Starter, Creator and Pro, 5 on Scale and Business [S14]. No tier changes this. At an assumed 90 seconds a track that is about 80 or 200 songs an hour (estimate, no source). A song that arrives while every slot is busy waits for one and may miss the 2-minute target (REQ-7 AC5).

## The three tiers

| Tier | Architecture | Stack | Capacity | Build time | Monthly cost at 1,000 songs |
| --- | --- | --- | --- | --- | --- |
| Simple | monolith, layered (one app, folders by job) | TypeScript, Next.js, Postgres | 2 songs recording at once, 5 on ElevenLabs Scale [S14]; thousands listening (estimate, no source); 1–5 developers | 8–32 AI hours | about $230–255 |
| Medium | front end + back-end API, layered or feature folders | TypeScript, Next.js front end, Hono API, Postgres | Same as Simple; adds a second client; two teams | 10–40 AI hours | about $230–255 |
| Complex | services split by product area, domain-driven (each service owns its data, a bounded context) | TypeScript, Next.js front end, four Hono services, Postgres, Redis, a queue | Same recording limit [S14]; tens of thousands listening (estimate, no source); three or more teams | 15–60 AI hours | about $230–255 |

Monthly cost is almost all per-song cost: about $0.23 a song (see Outside services). The Vercel plan is the founder's own and is not priced here. Recording 5 songs at once needs the ElevenLabs Scale plan, $299 a month [S1], in any tier.

### Simple: one app (recommended)

1. **Stack, parts and hosting.** One Next.js app in TypeScript on Vercel holds the pages, the API routes and the daily clean-up job [S13]. One Neon Postgres database holds each song's takeaways, lyrics, genre, time made, link code and maker's browser id. Vercel Blob holds the audio. The app calls Claude for the takeaways and lyrics and Eleven Music for the track. Making a song is one request that stays open and streams the four stages to the progress screen (REQ-7 AC1); Vercel allows 300 seconds per request on every plan [S5].
2. **What it handles.** 2 songs recording at once on the ElevenLabs Starter, Creator or Pro plan, 5 on Scale [S14]. Thousands of listeners at once (estimate, no source); Vercel adds function instances by itself [S6]. The free database (1 GB [S9]) holds roughly 300,000 songs' text; audio is about 1.5 MB a song (60 seconds of MP3 at 192 kbps, the model's default [S2]). One team of 1–5 developers. It is outgrown when a second client needs the API or a second team needs its own deploys.
3. **Build and run.** About 16 stories: 8–32 AI hours. About $230–255 a month at 1,000 songs: music $150–175 [S1], text about $70 [S3], ElevenLabs plan $6 [S1], database $0 [S9].
4. **Moving up.** To Medium: the business rules in `lib/` move unchanged into the API service, the route handlers are rewritten as API routes, and the pages call the API over HTTP. The database, Blob and outside services stay. 4–8 AI hours.

### Medium: front end and back end

1. **Stack, parts and hosting.** Two Vercel projects, deployed separately: a Next.js front end that holds only the pages, and a Hono API service in TypeScript [S10]. The API holds every rule and is the only part that touches the Neon database, Blob, Claude and Eleven Music. The front end calls it over HTTP through a Vercel rewrite, so the browser cookie stays on one address. The daily clean-up job runs in the API project.
2. **What it handles.** The same load and the same recording limit as Simple [S14], since it runs on the same functions, database and services (estimate, no source). What it adds: the API can be released and rolled back by itself and used by a second client, such as a chat bot or a phone app. Two teams of 2–5 developers. It is outgrown when areas of the API need to scale or deploy apart.
3. **Build and run.** About 20 stories: 10–40 AI hours. The extra stories are the API project, its contract tests, the rewrite and the second deploy. Monthly cost is the same as Simple, about $230–255 at 1,000 songs [S1][S3][S9]; the second project adds no new service.
4. **Moving up.** To Complex: the API is split into four services, each area's tables move to its own database, and a queue goes between making a song and recording it. The front end and the outside services stay. 12–30 AI hours.

### Complex: built for scale and several teams

1. **Stack, parts and hosting.** A Next.js front end and four Hono services, each its own Vercel project with its own data:
   - **Condense** turns notes into takeaways with Claude and owns the takeaway sets (its own Neon database). It is the only part that sees notes (REQ-13 AC1).
   - **Studio** writes lyrics and records tracks (Claude, Eleven Music) as queue jobs and owns the job records and their stage (its own Neon database) (REQ-7). The slow work retries by itself.
   - **Library** owns songs, links and audio (its own Neon database and Vercel Blob), deleting and the 90-day expiry (REQ-8, REQ-13, REQ-14).
   - **Limits** owns visitor ids and the hourly counts (Upstash Redis) (REQ-15).

   Gateway: Vercel routing in the front-end project sends each `/api/<area>` path to its service. Queue: Vercel Queues between Library and Studio, in beta [S11]. Cache: Redis holds only the hourly counts; song pages are not cached, so a deleted or expired song cannot be served from one (REQ-14 AC5, REQ-13 AC3). Monitoring: Vercel Observability across the five projects.
2. **What it handles.** The same recording limit as the other tiers: 2 songs at once, 5 on Scale [S14]. The queue holds a burst in order and retries failed jobs, but waiting songs can still miss the 2-minute target (REQ-7 AC5). Tens of thousands of listeners (estimate, no source); three or more teams, each deploying its own service.
3. **Build and run.** About 30 stories: 15–60 AI hours. About $230–255 a month at 1,000 songs: the same per-song costs [S1][S3], three Neon databases within the free plan [S9], Redis $0 up to 500,000 commands then $0.20 per 100,000 [S12], queue from $0.60 per million operations [S11]; the hourly counts and 1,000 queue jobs stay far inside both.
4. **Moving up.** This is the top tier. Growing further means more instances and a larger music plan, not a new shape.

## Recommendation

**Simple.** Nothing in the PRD or the founder's words calls for more: one website, anonymous visitors, no second client and one team. The founder asked to "keep the interface super simple, playful, and fast—no accounts or complicated setup required."

Move up when one of these is measured:

- **To Medium**: a second client (anything other than this website) needs to make or read songs, or a second team needs to deploy without the first.
- **To Complex**: three or more teams work on the product.

Songs waiting for the music service is not a reason to change tier, because every tier has the same recording limit. When, over any 7 days, fewer than 95% of songs are ready within 2 minutes because they wait for a recording slot (REQ-7 AC5), move to the ElevenLabs Scale plan: 5 at once, $299 a month [S1][S14].

## Picks for the Simple tier

The founder may replace the stack or any outside service. The host is settled.

### The stack

- **Pick**: TypeScript; Next.js (current release, App Router) with React; Postgres, changed only through migrations; the Clarity stylesheets in `docs/design/` linked as they are.
- **Why**: Next.js is Vercel's own framework, so pages, API routes, streamed progress and the scheduled job deploy with no extra setup [S13], and one language covers both the in-browser document reading and the server.
- **Monthly cost**: $0; all of it is open source.
- **Alternatives**: SvelteKit with Postgres (less code, fewer ready examples on Vercel). Python FastAPI with a React front end; this cannot be one app, so it would start at Medium.

### Where it runs

- **Vercel**, the founder's own provider. No price is shown and no other host is offered.
- The design stays inside Vercel's limits: 300 seconds per request and a 4.5 MB request body [S5], no local disk, and one scheduled run a day on Hobby [S7].
- **Expected use needs the Vercel Pro plan.** 1,000 songs a month, each kept 90 days, is about 3,000 songs kept at once: about 4.5 GB of audio at 1.5 MB a song. Hobby's Blob stops at 1 GB, about 650 songs kept at once, and Vercel blocks Blob for 30 days if that is passed [S8]. Hobby fits only a trial of up to about 200 songs a month.

### Outside services

| Need | Pick | Why | Rough monthly cost | Alternatives |
| --- | --- | --- | --- | --- |
| The track (REQ-6) | ElevenLabs Eleven Music API, model `music_v2_5` | It takes the exact lyric lines and a length for each part of the song, so the lyrics are the words sung and the track lands at 60 seconds [S2]. MP3 output plays in every current browser. Cleared for commercial use on paid plans [S1]. Records 2 tracks at once on Starter, Creator and Pro, 5 on Scale [S14]. | $0.15 a minute of music, about $0.15–0.18 a song; a paid plan is required, from $6 a month [S1]. $156–181 at 1,000 songs. Scale, for 5 at once, is $299 a month [S1]. | Google Lyria 3.5: $0.08 a song [S4], but its page does not say the length can be set. Suno has no official API, so it is not offered. |
| Takeaways and lyrics (REQ-4, REQ-5) | Claude Opus 5.5 through the Anthropic API | Lyric quality is the product, and the takeaways must not invent anything (REQ-4 AC4). | $4 per million tokens in, $20 out [S3]. About $0.07 a song for 40,000 characters of notes (estimate from those rates); $70 at 1,000 songs. | Claude Sonnet 5.5, about $0.035 a song. Claude Haiku 5.5, about $0.002 a song, with plainer lyrics [S3]. |
| Database | Neon Postgres, added from the Vercel Marketplace | Postgres that sleeps when idle, with no server to run. | $0 on the free plan: 1 GB and 100 compute hours a month. Then $0.106 per compute hour and $0.35 per GB [S9]. | Supabase Postgres (estimate, no source). |
| Audio storage (REQ-13) | Vercel Blob | Vercel functions have no disk to keep files on; Blob is on the founder's host and serves audio from its CDN. | On the founder's Vercel bill. Hobby's 1 GB is too small at expected use (see Where it runs). On Pro, $0.023 per GB stored and $0.05 per GB downloaded [S8]: under $1 a month for 4.5 GB stored and five plays a song (estimate). | Cloudflare R2 (estimate, no source). |
| Email | None | The product sends no email (mockup). | $0 | — |
| Payments | None | Nothing is sold. | $0 | — |

## Settings only the founder can supply

The orchestrator asks for these at the pick. Production will refuse to start without the two keys.

- An **Anthropic API key**, from the founder's Anthropic account with billing set up.
- An **ElevenLabs API key**, from an ElevenLabs account on a paid plan.
- The **product name**. The working name is "Notes to Song" (PRD Assumptions).
- The **web address** songs are shared from: the founder's own domain, or the free `vercel.app` address.
- Which **Vercel plan** the account is on. Expected use needs Pro (see Where it runs).

The database address and the Blob token are created by Vercel when the founder connects the two stores to the project; nobody types them.

## Assumptions

- Expected use is 1,000 songs a month. The PRD gives no number; cost moves with use at about $0.23 a song.
- The founder's Vercel plan is not known. Expected use needs Pro; Hobby holds about 650 songs at once.
- A song's audio is about 1.5 MB: 60 seconds of MP3 at 192 kbps, the `music_v2_5` default [S2]. A 70-second track is about 1.7 MB.
- Clearing cookies resets a visitor's 10-an-hour limit, so the limit slows one browser but does not cap total spend. The founder sets a monthly spend cap in the Anthropic and ElevenLabs accounts.
- Eleven Music's time to make a 60-second track is not published. Under 90 seconds is assumed. The first story that calls it measures this; if 95% in 2 minutes cannot be met, the music service is changed before more is built on it.
- ElevenLabs does not say whether a request over the recording limit waits or is refused [S14]. The app is assumed to wait and try again; the first story that calls it checks.
- The launch plan is ElevenLabs Starter, 2 songs recording at once. At 1,000 songs a month a third song at the same moment is rare, but those that wait may miss the 2-minute target.
- ElevenLabs bills the listed $0.15 a minute on any paid plan. Which plan 1,000 songs a month needs is not confirmed.
- Scale's $299 appears to include about 1,993 minutes of music, enough for 1,000 songs, which would make the month about $370. The pricing page's music table has no plan labels, so this is not confirmed [S1].
- Eleven Music sings the lyric lines it is given. No automatic check compares the sung words with the lyrics (REQ-5 AC4); QA listens.
- If the music service refuses lyrics under its own content rules, the user sees the REQ-11 AC2 message.
- Notes are sent to Anthropic to be condensed, and lyrics to ElevenLabs to be sung. The app stores neither the notes nor the file (REQ-13 AC1); the founder accepts those two companies' data terms.
- A song's link stops at 90 days exactly, but its stored record and audio may remain up to one more day, until the daily job runs.
- After a song is deleted its page is gone at once, but Vercel's CDN may serve the audio file for up to 60 seconds more to someone who holds the file's own address, and a browser that already played it may keep its copy [S15].
- Typical notes are 40,000 characters, about 13,000 tokens. Notes at the 100,000-character limit cost about twice as much in text, about $0.15.

## Sources

- [S1] ElevenLabs, "ElevenAPI Pricing", https://elevenlabs.io/pricing/api — no date on the page; accessed 2026-12-14.
- [S2] ElevenLabs, "Compose music" API reference, https://elevenlabs.io/docs/api-reference/music/compose, and "Music" capabilities, https://elevenlabs.io/docs/overview/capabilities/music — no date on the pages; accessed 2026-12-14.
- [S3] Anthropic, "Pricing", Claude Platform Docs, https://platform.claude.com/docs/en/about-claude/pricing — no date on the page; accessed 2026-12-14.
- [S4] Google, "Lyria 3.5", https://aistudio.google.com/docs/models/lyria-3.5 — updated September 2026; and "Gemini Developer API pricing", https://aistudio.google.com/docs/pricing — accessed 2026-12-14.
- [S5] Vercel, "Vercel Functions Limits", https://vercel.com/docs/functions/limitations — updated 2026-08-24.
- [S6] Vercel, "Fluid compute", https://vercel.com/docs/fluid-compute — updated 2026-08-24.
- [S7] Vercel, "Usage & Pricing for Cron Jobs", https://vercel.com/docs/cron-jobs/usage-and-pricing — updated 2026-07-15.
- [S8] Vercel, "Vercel Blob Pricing", https://vercel.com/docs/vercel-blob/usage-and-pricing — updated 2026-09-23.
- [S9] Neon, "Pricing", https://neon.com/pricing — updated 2026-12-14.
- [S10] Vercel, "Hono on Vercel", https://vercel.com/docs/frameworks/backend/hono — updated 2026-11-14.
- [S11] Vercel, "Queues: Pricing and Limits", https://vercel.com/docs/queues/pricing — updated 2026-08-12; beta status and the $0.60 rate from "Vercel Pricing", https://vercel.com/pricing — accessed 2026-12-14.
- [S12] Upstash, "Redis Pricing", https://upstash.com/pricing/redis — no date on the page; accessed 2026-12-14.
- [S13] Next.js, "Project structure and organization", https://nextjs.org/docs/app/getting-started/project-structure — updated 2026-07-21; and "Installation", https://nextjs.org/docs/app/getting-started/installation — updated 2026-12-04.
- [S14] ElevenLabs, "Eleven Music Model-Specific Terms" (page title "ElevenLabs Music Terms And Commercial Use Rights By Plan"), Exhibit A, concurrency limits, https://elevenlabs.io/eleven-music-model-specific-terms — updated 2026-10-09.
- [S15] Vercel, "Vercel Blob", Caching, https://vercel.com/docs/vercel-blob — updated 2026-08-26.
