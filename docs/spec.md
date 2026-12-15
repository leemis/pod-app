Full tests on: GitHub
Chosen tier: Simple
Chosen stack: TypeScript, Next.js (App Router), Postgres on Neon, Vercel Blob; Claude for takeaways and lyrics; ElevenLabs Eleven Music for the track
Chosen host: Vercel

# Tech spec

Second run. The founder chose Simple with the recommended stack on 2026-12-15. The three tiers are kept below. The engineering section, the stack rules in `rules/nextjs.md` and the Story 0 baseline cover Simple only.

## What the PRD asks for

- **Users**: anonymous makers and teammates. No accounts (Must-haves).
- **Data per song**: takeaways, lyrics, genre, time made, audio. Notes and documents are never stored (REQ-13 AC1). Songs last 90 days (REQ-13 AC3).
- **Targets**: 95% of songs ready within 2 minutes (REQ-7 AC5); at most 10 songs an hour per visitor (REQ-15); tracks of 50 to 70 seconds (REQ-6 AC1). The PRD gives no target for the number of users or songs.
- **Founder's words**: hosting is the founder's own Vercel account; no stack in mind, a recommendation was asked for and accepted.

## Choices that are the same in every tier

Each one is here because a requirement or a limit of Vercel or the music service calls for it.

- **Documents are read in the browser.** The file's text is pulled out on the user's device and put in the text box (REQ-2 AC3). The file itself never reaches the server, which keeps REQ-13 AC1 and avoids Vercel's 4.5 MB limit on a request [S5]; the PRD allows 10 MB files (REQ-2 AC2).
- **A visitor is one browser**, known by a random id of 128 bits in a cookie. The id is never shown or sent anywhere else, so it cannot be guessed. It counts the 10 songs an hour (REQ-15) and decides who sees **Delete** (REQ-14 AC1).
- **Clean lyrics are checked in code** against an English word list before the track is recorded; a failed check rewrites the lyrics once (REQ-5 AC5).
- **Expiry**: a song's link stops working 90 days after it was made, checked when the page is opened. A daily scheduled job then removes the record; the audio file carries its own 91-day expiry in Blob storage [S8][S15] (REQ-13 AC3). Vercel's Hobby plan allows one scheduled run a day [S7].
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

### Simple: one app (chosen)

1. **Stack, parts and hosting.** One Next.js app in TypeScript on Vercel holds the pages, the API routes and the daily clean-up job [S13]. One Neon Postgres database holds each song's takeaways, lyrics, genre, time made, link code and maker's browser id. Vercel Blob holds the audio. The app calls Claude for the takeaways and lyrics and Eleven Music for the track. Making a song is one request that stays open and streams the four stages to the progress screen (REQ-7 AC1); Vercel allows 300 seconds per request on every plan [S5].
2. **What it handles.** 2 songs recording at once on the ElevenLabs Starter, Creator or Pro plan, 5 on Scale [S14]. Thousands of listeners at once (estimate, no source); Vercel adds function instances by itself [S6]. The free database (1 GB [S9]) holds roughly 300,000 songs' text; audio is about 1.5 MB a song (60 seconds of MP3 at 192 kbps, the model's default [S2]). One team of 1–5 developers. It is outgrown when a second client needs the API or a second team needs its own deploys.
3. **Build and run.** About 16 stories: 8–32 AI hours. About $230–255 a month at 1,000 songs: music $150–175, bought ahead as pay-as-you-go credits at $0.15 a minute [S1]; text about $70 [S3]; the ElevenLabs Starter plan $6, which includes 40 music minutes [S1]; database $0 [S9].
4. **Moving up.** To Medium: the business rules in `lib/` move unchanged into the API service, the route handlers are rewritten as API routes, and the pages call the API over HTTP. The database, Blob and outside services stay. 4–8 AI hours.

### Medium: front end and back end

1. **Stack, parts and hosting.** Two Vercel projects, deployed separately: a Next.js front end that holds only the pages, and a Hono API service in TypeScript [S10]. The API holds every rule and is the only part that touches the Neon database, Blob, Claude and Eleven Music. The front end calls it over HTTP through a Vercel rewrite, so the browser cookie stays on one address. The daily clean-up job runs in the API project.
2. **What it handles.** The same load and the same recording limit as Simple [S14], since it runs on the same functions, database and services (estimate, no source). What it adds: the API can be released and rolled back by itself and used by a second client, such as a chat bot or a phone app. Two teams of 2–5 developers. It is outgrown when areas of the API need to scale or deploy apart.
3. **Build and run.** About 20 stories: 10–40 AI hours. The extra stories are the API project, its contract tests, the rewrite and the second deploy. Monthly cost is the same as Simple, about $230–255 at 1,000 songs [S1][S3][S9]; the second project adds no new service.
4. **Moving up.** To Complex: the API is split into four services, each area's tables move to its own database, and a queue goes between making a song and recording it. The front end and the outside services stay. 12–30 AI hours.

### Complex: built for scale and several teams

1. **Stack, parts and hosting.** A Next.js front end and four Hono services, each its own Vercel project:
   - **Condense** turns notes into takeaways with Claude and keeps no data. It is the only part that sees notes (REQ-13 AC1).
   - **Studio** writes lyrics and records tracks (Claude, Eleven Music) as queue jobs and owns the job records (its own Neon database) (REQ-7).
   - **Library** owns songs with their takeaways, links and audio (its own Neon database and Vercel Blob), deleting and the 90-day expiry (REQ-8, REQ-13, REQ-14).
   - **Limits** owns visitor ids and the hourly counts (Upstash Redis) (REQ-15).

   Gateway: Vercel routing sends each `/api/<area>` path to its service. Queue: Vercel Queues between Library and Studio, in beta [S11]. Cache: Redis holds only the hourly counts; song pages are never cached (REQ-14 AC5). Monitoring: Vercel Observability.
2. **What it handles.** The same recording limit: 2 songs at once, 5 on Scale [S14]. The queue holds a burst and retries failed jobs, but waiting songs can still miss the 2-minute target (REQ-7 AC5). Tens of thousands of listeners (estimate, no source); three or more teams, each deploying its own service.
3. **Build and run.** About 30 stories: 15–60 AI hours. About $230–255 a month at 1,000 songs: the same per-song costs [S1][S3]; two Neon databases within the free plan [S9]; Redis $0 up to 500,000 commands [S12]; the queue $0.60 per million operations [S11], under $1 at this use.
4. **Moving up.** This is the top tier. Growing further means more instances and a larger music plan, not a new shape.

## Recommendation

**Simple.** Nothing in the PRD or the founder's words calls for more: one website, anonymous visitors, no second client and one team. The founder asked to "keep the interface super simple, playful, and fast—no accounts or complicated setup required." The founder chose it on 2026-12-15.

Move up when one of these is measured:

- **To Medium**: a second client (anything other than this website) needs to make or read songs, or a second team needs to deploy without the first.
- **To Complex**: three or more teams work on the product.

Songs waiting for the music service is not a reason to change tier, because every tier has the same recording limit. When, over any 7 days, fewer than 95% of songs are ready within 2 minutes because they wait for a recording slot (REQ-7 AC5), move to the ElevenLabs Scale plan: 5 at once, $299 a month [S1][S14].

## Picks for the Simple tier

The founder accepted all three on 2026-12-15. The host was already settled.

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
| The track (REQ-6) | ElevenLabs Eleven Music API, model `music_v2_5` | It takes the exact lyric lines and a length for each part of the song, so the lyrics are the words sung and the track lands at 60 seconds [S2]. MP3 output plays in every current browser. Cleared for commercial use on paid plans [S1]. Records 2 tracks at once on Starter, Creator and Pro, 5 on Scale [S14]. | $0.15 a minute of music, about $0.15–0.18 a song. A paid plan is needed, from $6 a month (Starter, 40 music minutes included); past those minutes, pay-as-you-go credits are bought ahead at the same rate [S1]. $156–181 at 1,000 songs. Scale, for 5 at once, is $299 a month [S1]. | Google Lyria 3.5: $0.08 a song [S4], but its page does not say the length can be set. Suno has no official API, so it is not offered. |
| Takeaways and lyrics (REQ-4, REQ-5) | Claude Opus 5.5 through the Anthropic API | Lyric quality is the product, and the takeaways must not invent anything (REQ-4 AC4). | $4 per million tokens in, $20 out [S3]. About $0.07 a song for 40,000 characters of notes (estimate from those rates); $70 at 1,000 songs. | Claude Sonnet 5.5, about $0.035 a song. Claude Haiku 5.5, about $0.002 a song, with plainer lyrics [S3]. |
| Database | Neon Postgres, added from the Vercel Marketplace | Postgres that sleeps when idle, with no server to run. | $0 on the free plan: 1 GB and 100 compute hours a month. Then $0.106 per compute hour and $0.35 per GB [S9]. | Supabase Postgres (estimate, no source). |
| Audio storage (REQ-13) | Vercel Blob | Vercel functions have no disk to keep files on; Blob is on the founder's host and serves audio from its CDN. | On the founder's Vercel bill. Hobby's 1 GB is too small at expected use (see Where it runs). On Pro, $0.023 per GB stored [S8]: about $0.10 a month for 4.5 GB (estimate). Downloads are part of Vercel's flat-rate CDN on Pro [S8]. | Cloudflare R2 (estimate, no source). |
| Email | None | The product sends no email (mockup). | $0 | — |
| Payments | None | Nothing is sold. | $0 | — |

## Settings only the founder can supply

Answers recorded 2026-12-15 (PRD, Founder's words).

- **Anthropic API key**: pending. The founder pastes it into Vercel's environment settings as `ANTHROPIC_API_KEY` before release.
- **ElevenLabs API key** (paid plan): pending. The founder pastes it as `ELEVENLABS_API_KEY` before release.
- **Product name**: "Notes to Song". It is a constant in the code, not a setting.
- **Web address**: the free `vercel.app` address, known once the Vercel project exists. The app needs no setting for it: a song's link is the address its page is served at. `release.config` reads it from `RELEASE_URL`.
- **Vercel plan**: not answered. Expected use needs Pro (see Where it runs).

Production will not build or start without the two keys (see Engineering, Configuration and secrets). The database address and the Blob store id are created by Vercel when the two stores are connected to the project; nobody types them.

## Engineering: Simple

### Architecture diagram

```mermaid
flowchart LR
  subgraph BROWSER["Visitor's browser"]
    UI["Pages and audio player. Dropped documents are read here"]
  end
  subgraph VERCEL["Vercel, the founder's account"]
    APP["Notes to Song: one Next.js app (pages and route handlers)"]
    CRON["Vercel Cron, once a day"]
    BLOB[("Vercel Blob, public store: audio files")]
  end
  DB[("Neon Postgres: songs, makes")]
  CLAUDE["Anthropic API: Claude Opus 5.5"]
  MUSIC["ElevenLabs API: Eleven Music"]

  UI -->|"notes text and genre, remix genre, delete"| APP
  APP -->|"progress stages, song page"| UI
  UI -->|"plays the MP3 from its address"| BLOB
  APP -->|"song rows and hourly counts, SQL"| DB
  APP -->|"notes or takeaways in, takeaways or lyrics out"| CLAUDE
  APP -->|"lyrics and genre in, MP3 out"| MUSIC
  APP -->|"upload MP3 with a 91-day expiry, delete MP3"| BLOB
  CRON -->|"GET /api/cron/expire with the cron secret"| APP
```

### Code structure

The layout is Next.js's "store project files outside of `app`" strategy with no `src/` folder, which is the `create-next-app` default [S13]. The folders under `lib/` are the layers of the monolith. `lib/db/` is the data access layer Next.js recommends for new projects [S17].

```
app/                          routes only: parse the request, call lib/songs, shape the reply
  layout.tsx                  root layout: imports the two design stylesheets and app.css; app bar
  app.css                     layout-only CSS (the mockup's layout classes)
  page.tsx                    make page (/)
  not-found.tsx               "We can't find this song"
  error.tsx, global-error.tsx error screens
  s/[code]/page.tsx           song page
  api/songs/route.ts                  POST: make a song, streams the stages
  api/songs/[code]/route.ts           DELETE: delete a song
  api/songs/[code]/remix/route.ts     POST: remix, streams the stages
  api/health/route.ts                 GET: health check
  api/cron/expire/route.ts            GET: daily clean-up
  api/dev/audio/[name]/route.ts       GET: local audio; 404 unless the audio store is local
  api/_respond.ts             turns a SongError into a status and a JSON body
components/                   React components: no data access, no secrets
lib/
  config.ts                   the only reader of process.env; throws when a required setting is missing
  log.ts                      the only caller of console
  shared/                     runs in browser and server: genres, limits, messages, notes checks, error codes, stream events
  documents/                  browser only: text from .txt, .md, .docx and .pdf, read with PDF.js and mammoth [S31]
  songs/                      business rules, server only: make, remix, get, delete (delete-song.ts, with the one maker check), expire, use limit, takeaways, lyrics, clean check, link code, visitor cookie (visitor.ts), health
  db/                         data access, server only: schema.ts (the one file here without the server-only import; drizzle-kit loads it), client.ts, one file of queries per table
  services/                   outside services, server only: text-model.ts, music.ts, audio-store.ts, each real and fake; index.ts picks from config
drizzle/                      generated SQL migrations, one folder each
public/                       static files
scripts/                      seed.ts (sample data, local only), check-structure.mjs
tests/
  unit/                       Vitest: lib/shared and lib/songs rules
  api/                        Vitest: route handlers against the test database and fake services
  e2e/                        Playwright: the journeys at 1280 and 390
  fixtures/                   sample notes, documents, a short MP3, and empty-module.ts, which stands in for server-only in Vitest
checks/                       test, lint, types (CI runs these)
instrumentation.ts            loads config at server start; logs uncaught request errors
next.config.ts                Cache Components on; loads config so a build without settings fails
vercel.json                   build command, cron, which branches deploy
drizzle.config.ts, playwright.config.ts, vitest.config.mts, eslint.config.mjs, stylelint.config.mjs
```

Two departures from the starter template. Tailwind, a `create-next-app` default [S13], is left out because the Clarity stylesheets in `docs/design/` are the styling system and a second one would give screens a second source of colours and sizes. Tests live in one `tests/` folder rather than beside the code, so the locked test files of a story are in one place.

**Business rules live in `lib/songs/`.** Files in `app/` stay thin: they parse, call one `lib/songs` function and return.

**Naming.** File and folder names under `app/`, `components/`, `lib/` and `scripts/` are lower-case, with hyphens between words: Vercel builds on a file system that tells `Header.tsx` from `header.tsx`, and Windows and macOS do not [S37]. Next.js's own file names stay as they are [S13]. Tables and columns are snake_case in the database [S36].

**The path of one request, making a song:**

1. `components/make-form.tsx` checks the notes and genre with `lib/shared` (REQ-1, REQ-3) and sends `POST /api/songs` with the notes text and genre.
2. `app/api/songs/route.ts` checks the request comes from this site, parses the body with its zod schema, reads or creates the visitor cookie, and calls `makeSong` in `lib/songs/make-song.ts`. It streams what `makeSong` reports, one JSON line per stage.
3. `makeSong` takes a place in the hourly count (`lib/db/makes.ts`, REQ-15), asks Claude for takeaways (`lib/services/text-model.ts`) and checks them (3 to 5, 120 characters, REQ-4), asks for lyrics and runs the clean check (REQ-5), asks Eleven Music for the track (`lib/services/music.ts`, REQ-6), uploads the MP3 (`lib/services/audio-store.ts`) and inserts the song row (`lib/db/songs.ts`). The notes live only in this request's memory.
4. The last line of the stream carries the new link code, or an error code. The browser opens `/s/<code>`.
5. `app/s/[code]/page.tsx` calls `getSong` in `lib/songs`, which reads the row through `lib/db/songs.ts` (unexpired rows only) and returns just what the page shows, plus whether this browser made it (REQ-8 AC7). For that it calls `isMaker`, the one check of visitor against maker, exported from `lib/songs/delete-song.ts`; deleting uses the same function (REQ-14 AC1). The maker's id itself is never returned.

### Production practices

- **Configuration and secrets.** `lib/config.ts` reads every setting and throws, naming what is missing. `next.config.ts` and `instrumentation.ts` both load it, so a deploy without a required setting fails its build and the previous deploy keeps serving, and a server that somehow lacks one will not start [S20]. Values live only in Vercel's environment settings; `.env.example` lists names. No placeholder values.

  | Setting | Supplied by | Required |
  | --- | --- | --- |
  | `ANTHROPIC_API_KEY` | the founder | always, unless `OUTSIDE_SERVICES=fake` |
  | `ELEVENLABS_API_KEY` | the founder | always, unless `OUTSIDE_SERVICES=fake` |
  | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Neon's Vercel integration [S26] | always; the second only where migrations run |
  | `BLOB_STORE_ID` | Vercel, when the Blob store is connected [S15] | on Vercel; elsewhere, without it, audio is kept in `.tmp/audio/` for development and tests |
  | `CRON_SECRET` | generated at setup, 16 characters or more [S22] | in Production |
  | `OUTSIDE_SERVICES` | optional; `fake` swaps Claude and Eleven Music for fakes | refused when `VERCEL_ENV` is `production` [S25] |

- **Errors.** `lib/songs` throws a `SongError` with a code from one list in `lib/shared/errors.ts`. `app/api/_respond.ts` maps codes to statuses (400 bad input, 403 not the maker, 404 not found, 429 use limit, 500 anything else). The browser turns a code into the PRD's message from `lib/shared/messages.ts` (REQ-11). No stack trace or provider message reaches a response.
- **Logging and monitoring.** `lib/log.ts` writes one JSON line per event to Vercel's runtime logs: event name, song code, error code, milliseconds. It never writes notes, takeaways or lyrics (REQ-13 AC1), or a visitor id (REQ-14 AC1). `instrumentation.ts` logs uncaught request errors [S20]. A `song_ready` line with its duration lets the 2-minute target be measured (REQ-7 AC5). Monitoring is Vercel Observability and `GET /api/health`, which queries the database and returns the deployed commit [S25]. No third-party monitor.
- **Data: migrations.** Drizzle ORM with the `pg` driver and a connection pool, as Neon recommends on Vercel [S21]. `drizzle-kit generate` writes a migration folder from `lib/db/schema.ts`; `drizzle-kit migrate` applies it [S28]. The Vercel build command is `npm run db:migrate && npm run build`, so migrations run at every deploy before the new code serves [S26]. Migrations only add; the old build keeps serving until the new one is live.
- **Data: backup and restore.** `release.backup` makes a Neon branch of production before a release that changes migrations; it expires after 14 days [S27]. Neon also keeps 6 hours of history on the free plan for an instant restore [S27]. Audio has no backup; Blob states 11 nines of durability [S15].
- **Security: sign-in and sessions.** None; there are no accounts. The visitor cookie holds only a random id of 128 bits (16 bytes from Node's `randomBytes`, written as 32 hex characters), `HttpOnly`, `Secure`, `SameSite=Lax`, lasting one year (REQ-14, REQ-15). It is not signed and needs no secret: the id cannot be guessed, and it appears in no page, response or log. A cookie value in any other form is treated as no cookie.
- **Security: access checks.** One function, `isMaker` in `lib/songs/delete-song.ts`, compares the cookie's id with the song's maker; deleting and the song page both use it (REQ-14 AC1, REQ-8 AC7). Every POST and DELETE handler refuses a request whose `Origin` header is missing or names a host other than the request's `Host`. Next.js makes this same comparison for Server Actions only, to stop another site's form from calling them [S17]; this app uses route handlers so it can stream the stages, so it makes the comparison itself. The cron route compares the `Authorization` header with `Bearer ` followed by `CRON_SECRET` [S22]. Link codes are 10 random letters and digits (REQ-8 AC2).
- **Security: input checks.** Each request body is parsed with a Zod schema before use, the library the Next.js forms guide names for server-side validation [S35][S17]; notes are held to 200–100,000 characters on the server as well as in the browser (REQ-1). Claude's replies come back as structured output through the SDK's Zod helper and are checked by the same kind of schema [S30]. Lyrics and takeaways are shown as text, never as HTML.
- **Security: dependency updates.** Dependabot version updates, weekly, for npm, from `.github/dependabot.yml` [S34]. The kit's CI scans every pull request for secrets.
- **Tests.** Unit tests in `tests/unit/` and API contract tests in `tests/api/` run in Vitest [S19]. End-to-end tests in `tests/e2e/` run in Playwright against a production build, in Chromium at 1280 and 390 [S19][S33]. Tests use `OUTSIDE_SERVICES=fake`, a local audio store, and PGlite (Postgres running inside Node) started by `pglite-server` with the same driver and migrations as production [S29]. Vitest and the seed script run outside Next.js, so they resolve `server-only` to an empty module (see the baseline) [S38]. CI runs `checks/test`, `checks/lint` and `checks/types`.
- **Deploy and rollback.** Vercel deploys from Git [S23]. The production branch is `release`; `main` and `batch/*` get preview deployments, each with its own Neon database branch [S26]; `story/*` branches do not deploy. Roll back with Vercel's Instant Rollback, then promote the next good deployment to resume automatic deploys [S24]. On Hobby only the previous deployment can be restored [S24].
- **Left out.** Email, payments, sign-in, a cache and a queue: the product has no use for them.

## Baseline for Story 0

The stories role copies this into `stories/STR-0.md`, beside the baseline every project gets.

**Project**
- Create the app with `create-next-app`: TypeScript, ESLint, App Router, no Tailwind, no `src/`, Cache Components on [S13]. `next.config.ts` sets `cacheComponents: true` and `partialPrefetching: true` [S16].
- Node.js 24 (Vitest 5 needs 24.15 or later [S19]), pinned in `.nvmrc` and `package.json` `engines`. npm. TypeScript 6 as `typescript` until typescript-eslint supports 7 [S18].
- The folders, `lib/config.ts`, `lib/log.ts`, `instrumentation.ts` and the settings table from the engineering section. `.env.example` lists names only.
- `server-only` is installed as a dependency. Next.js handles the import itself [S17]; anywhere else the package throws when loaded, except under the `react-server` condition, where it is an empty file [S38]. So three tools that load `lib/` outside Next.js are set up for it:
  - Vitest: `vitest.config.mts` aliases `server-only` to `tests/fixtures/empty-module.ts`.
  - The seed script: `npm run seed` is `tsx --conditions=react-server scripts/seed.ts`.
  - drizzle-kit: it loads only `lib/db/schema.ts`, which does not import `server-only` and imports nothing from `lib/`.
- The worked example crosses every layer once: a route, a `lib/songs` function, a `lib/db` query with its migration, and one test of each kind.

**Checks**
- The kit's workflow only runs `bash checks/<name>`. Each script therefore switches to Node 24 if the runner's default differs, and runs `npm ci`, itself.
- `checks/test` runs the full suite: `npm run test` (Vitest: unit and API contract tests), then `npm run test:e2e` (Playwright, after `npx playwright install --with-deps chromium`). When `docs/spec.md` says `Full tests on: this computer` and `GITHUB_ACTIONS` is `true`, it skips the slow tests (end-to-end) and prints "Slow tests skipped on GitHub; they run on this computer before each merge." It reads that line each time it runs. Only the founder changes that line.
- The full regression command for batch QA is `bash checks/test`.
- `checks/lint` runs `npm run lint`: ESLint, Stylelint on `app/**/*.css`, and `scripts/check-structure.mjs`. `checks/types` runs `npm run types`: the TypeScript compiler with `--noEmit`.

**Web**
- End-to-end tests run in `checks/test`, against `npm run build` and `npm run start` [S19].
- Engines: Chromium only, at 1280 and 390 pixels wide (REQ-12 AC1). The one setting is the `projects` list in `playwright.config.ts`, shared by local QA and CI. Why: the founder has not asked for automated tests in another engine, and the PRD's list of supported browsers is not that ask. The README documents the setting.
- Deploy preview: Vercel's built-in preview for each pull request [S23]. No workflow is needed.

**Back end**
- API contract tests in `tests/api/` cover each route's statuses and bodies.
- Migrations run in CI (`checks/test` applies every migration to a fresh test database first) and at deploy (the Vercel build command).
- Health check: `GET /api/health` returns 200 with the commit, or 503 when the database cannot be reached.

**Vercel**
- Connect the GitHub repository; set the production branch to `release` [S23].
- `vercel.json`: the build command `npm run db:migrate && npm run build`; one cron, `/api/cron/expire` at `0 8 * * *` [S22]; `git.deploymentEnabled` off for `story/**` [S23].
- Add Neon Postgres from the Marketplace with preview branches on [S26]. Connect a public Blob store to Production and Preview [S15].
- Environment settings by name, from the table above. Preview sets `OUTSIDE_SERVICES=fake`. Generate `CRON_SECRET`.
- `release.config` is written. Once the Vercel project exists, confirm the backup command runs and record the address `RELEASE_URL` should hold in the README.

**Local**
- `npm run db:local` starts the PGlite server; `npm run seed` adds sample songs and refuses to run on Vercel. There is no email, so no reader for sent messages.

## Assumptions

- Expected use is 1,000 songs a month. The PRD gives no number; cost moves with use at about $0.23 a song.
- The founder's Vercel plan is not known. Expected use needs Pro; Hobby holds about 650 songs at once.
- A song's audio is about 1.5 MB: 60 seconds of MP3 at 192 kbps, the `music_v2_5` default [S2]. A 70-second track is about 1.7 MB.
- Clearing cookies resets a visitor's 10-an-hour limit, so the limit slows one browser but does not cap total spend. The founder sets a monthly spend cap in the Anthropic and ElevenLabs accounts.
- Eleven Music's time to make a 60-second track is not published. Under 90 seconds is assumed. The first story that calls it measures this; if 95% in 2 minutes cannot be met, the music service is changed before more is built on it.
- That measurement needs the two API keys on the builder's machine. The keys are pending until release; without them the measurement waits until just before release.
- ElevenLabs does not say whether a request over the recording limit waits or is refused [S14]. The app is assumed to wait and try again; the first story that calls it checks.
- The launch plan is ElevenLabs Starter, 2 songs recording at once. At 1,000 songs a month a third song at the same moment is rare, but those that wait may miss the 2-minute target.
- ElevenLabs bills the listed $0.15 a minute on any paid plan. Which plan 1,000 songs a month needs is not confirmed.
- Scale's $299 appears to include about 1,993 minutes of music, enough for 1,000 songs, which would make the month about $370. The pricing page's music table has no plan labels, so this is not confirmed [S1].
- Eleven Music sings the lyric lines it is given. No automatic check compares the sung words with the lyrics (REQ-5 AC4); QA listens.
- The app asks for parts that add up to 60 seconds, and `music_v2_5` keeps to the lengths it is given [S2]. The app does not measure the track it gets back (REQ-6 AC1); QA checks.
- If the music service refuses lyrics under its own content rules, the user sees the REQ-11 AC2 message.
- Notes are sent to Anthropic to be condensed, and lyrics to ElevenLabs to be sung. The app stores neither the notes nor the file (REQ-13 AC1); the founder accepts those two companies' data terms.
- Besides what REQ-13 AC1 lists, each song's record holds its link code, the maker's browser id, whether Surprise Me picked the genre and the audio's address (REQ-8, REQ-14, REQ-3 AC4).
- A separate count holds a browser id and a time for each make, for the hourly limit (REQ-15). The daily job removes entries older than a day.
- The hourly limit counts songs being made as well as songs made. A make that fails gives its place back.
- A song's link stops at 90 days exactly. Its record may remain up to one more day, until the daily job runs, and its audio file up to 91 days after it was made.
- Delete removes the audio first, then the record. If the second step fails the song stays with "The song didn't load" until Delete is pressed again.
- After a song is deleted its page is gone at once, but Vercel's CDN may serve the audio file for up to 60 seconds more to someone who holds the file's own address, and a browser that already played it may keep its copy [S15].
- The visitor cookie lasts one year, so a maker can delete a song for its whole 90 days.
- The visitor cookie is not signed. Its id is 128 random bits and is never shown, so nobody can guess another browser's id; a signature would add nothing, since anyone can already get a fresh id by clearing cookies.
- The seed script reaches the empty `server-only` file through Node's `--conditions` flag, passed by tsx [S38]. If tsx does not pass it on, the script is run with `node --conditions=react-server --import tsx` instead.
- Typical notes are 40,000 characters, about 13,000 tokens. Notes at the 100,000-character limit cost about twice as much in text, about $0.15.
- Preview deployments use fake versions of Claude and Eleven Music, so they cost nothing and need no keys. Real songs are made only in Production, or on a machine that has the keys.
- Neon's free plan allows 10 database branches [S27]. Previews are limited to `main` and `batch/*` to stay inside it; old preview branches are deleted by hand.
- The backup command needs the Neon CLI installed and signed in on the machine that runs `./release`, and a Neon project the CLI can reach. Story 0 confirms this before the first release.
- Vercel on Hobby deploys a private GitHub repository only from a personal account, not an organisation [S23].
- Tests run on PGlite through `pglite-server`, whose handling of several connections is not guaranteed for every case [S29]. If the pool misbehaves, tests use one connection, or a Docker Postgres.
- Vercel marks Cron Jobs as legacy and Schedules, their replacement, as beta [S22]. The daily job uses Cron Jobs and moves when Schedules leaves beta.
- The clean-lyrics word list is the English set in the `obscenity` package, last released in 2025 [S32].

## Sources

- [S1] ElevenLabs, "ElevenAPI Pricing", https://elevenlabs.io/pricing/api — no date on the page; accessed 2026-12-15.
- [S2] ElevenLabs, "Compose music" API reference, https://elevenlabs.io/docs/api-reference/music/compose, and "Music" capabilities, https://elevenlabs.io/docs/overview/capabilities/music — no date on the pages; accessed 2026-12-15.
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
- [S15] Vercel, "Vercel Blob", https://vercel.com/docs/vercel-blob — updated 2026-08-26.
- [S16] Next.js, "Caching", https://nextjs.org/docs/app/getting-started/caching — updated 2026-12-15; and "Route Segment Config", https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config — updated 2026-10-01.
- [S17] Next.js, "How to think about data security in Next.js", https://nextjs.org/docs/app/guides/data-security — updated 2026-11-11.
- [S18] Next.js, "ESLint Plugin", https://nextjs.org/docs/app/api-reference/config/eslint — updated 2026-11-06.
- [S19] Next.js, "How to set up Vitest with Next.js", https://nextjs.org/docs/app/guides/testing/vitest — updated 2026-11-17; and "How to set up Playwright with Next.js", https://nextjs.org/docs/app/guides/testing/playwright — updated 2026-12-02.
- [S20] Next.js, "How to set up instrumentation", https://nextjs.org/docs/app/guides/instrumentation — updated 2026-08-06.
- [S21] Neon, "Connecting to Neon from Vercel", https://neon.com/docs/guides/vercel-connection-methods — updated 2026-11-18.
- [S22] Vercel, "Managing Cron Jobs", https://vercel.com/docs/cron-jobs/manage-cron-jobs — updated 2026-08-11; and "Schedules", https://vercel.com/docs/schedules — updated 2026-10-26.
- [S23] Vercel, "Deploying Git Repositories with Vercel", https://vercel.com/docs/git — updated 2026-09-18.
- [S24] Vercel, "Performing an Instant Rollback on a Deployment", https://vercel.com/docs/instant-rollback — updated 2026-07-07.
- [S25] Vercel, "System environment variables", https://vercel.com/docs/environment-variables/system-environment-variables — updated 2026-07-15.
- [S26] Neon, "Connecting with the Vercel-Managed Integration", https://neon.com/docs/guides/vercel-managed-integration — updated 2026-12-11.
- [S27] Neon, "Neon plans", https://neon.com/docs/introduction/plans — updated 2026-12-11; and "branches" (CLI reference), https://neon.com/docs/cli/branches — updated 2026-12-03.
- [S28] Drizzle, "Drizzle migrations fundamentals", https://orm.drizzle.team/docs/migrations — no date on the page; accessed 2026-12-15.
- [S29] ElectricSQL, "PGlite Socket", https://pglite.dev/docs/pglite-socket — no date on the page; accessed 2026-12-15.
- [S30] Anthropic, "Structured outputs", Claude Platform Docs, https://platform.claude.com/docs/en/build-with-claude/structured-outputs — no date on the page; accessed 2026-12-15.
- [S31] Mozilla, PDF.js "Getting Started" (v6.5.438), https://mozilla.github.io/pdf.js/getting_started/; and mammoth.js README, https://github.com/mwilliamson/mammoth.js — no dates on the pages; accessed 2026-12-15.
- [S32] obscenity README (v0.4.4), https://unpkg.com/obscenity@0.4.4/README.md — no date on the page; accessed 2026-12-15.
- [S33] Playwright, "Web server", https://playwright.dev/docs/test-webserver — no date on the page; accessed 2026-12-15.
- [S34] GitHub Docs, "Configuring Dependabot version updates", https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuring-dependabot-version-updates — no date on the page; accessed 2026-12-15.
- [S35] Next.js, "How to create forms with Server Actions", Form validation, https://nextjs.org/docs/app/guides/forms — updated 2026-12-15.
- [S36] Drizzle, "Drizzle schema", https://orm.drizzle.team/docs/sql-schema-declaration — no date on the page; accessed 2026-12-15.
- [S37] Vercel, "Troubleshooting Build Errors" (guide "How do I resolve a 'module not found' error?"), https://vercel.com/kb/guide/how-do-i-resolve-a-module-not-found-error — updated 2026-09-21.
- [S38] `server-only` package (v0.0.1), `package.json`, https://unpkg.com/server-only/package.json — no date on the page; accessed 2026-12-15.
