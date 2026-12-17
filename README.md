# Notes to Song

Notes to Song turns long, messy notes — a meeting, a lecture, a document — into a catchy song of about 60 seconds. A **maker** pastes notes or drops a document, picks a genre (Country, Pop, Metal, Rock, Christmas or Surprise Me) and gets a song page with the track, the key takeaways and the lyrics. **Teammates** open the link to listen. There are no accounts. The product is described in [docs/prd.md](docs/prd.md) and its architecture in [docs/spec.md](docs/spec.md).

## Run it from a fresh clone

You need Node.js 24 (24.15 or later; `.nvmrc` says 24) and npm.

```bash
nvm use                         # or install Node 24 another way
npm ci
git config core.hooksPath hooks # the repository's git hooks (secrets, screenshots, pushes to main)
npm run db:local                # in a second terminal: PGlite Postgres on 127.0.0.1:5432, kept in .tmp/pglite
```

Set the environment (names are in [.env.example](.env.example); values never go in the repository). For local work without API keys:

```bash
export DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres
export OUTSIDE_SERVICES=fake    # fakes stand in for Claude and Eleven Music
npm run db:migrate              # applies every migration in drizzle/
npm run seed                    # sample songs; refuses to run when VERCEL or VERCEL_ENV is set
npm run dev                     # http://localhost:3000
```

The seed adds two song pages to walk: `/s/launchsync` (Country) and `/s/surprise01` (Surprise Me: Metal). With `OUTSIDE_SERVICES=fake`, a new song's takeaways are the first sentences of your notes; notes containing `[fake-takeaways:2]` show the "no clear takeaways" message. Both seed songs have lyrics; a database seeded before lyrics existed keeps its empty ones, so start from a fresh database to see them. A new song's fake lyrics sing your takeaways in a Verse and a Chorus; notes that start with `[fake-lyrics:swear-always]` show the failure message, and `[fake-lyrics:16]` gives exactly 16 lines.

The fake music service returns `tests/fixtures/song.mp3`, 62 seconds of silence, so every song page has a working player (play/pause, seek, `0:00 / 1:02`). Without `BLOB_STORE_ID` the MP3s are kept in `.tmp/audio/` and served from `/api/dev/audio/<name>`, which answers 404 when a Blob store is connected. Seed songs get the same MP3; a database seeded before STR-4 keeps songs with no audio, which show "The song didn't load.", so start from a fresh database. Notes that start with `[fake-music:fail]` make the fake music service fail, and no song is saved. On Vercel the MP3 goes to Blob with a 91-day expiry (`ttlDays: 91`).

**Copy link** on a song page copies the page's own address (for example `http://localhost:3000/s/launchsync`) and shows "Link copied". To see the fallback for a browser that blocks copying, deny the site's clipboard permission (or run `Object.defineProperty(navigator.clipboard, "writeText", { value: () => Promise.reject() })` in the devtools console) and press it again: the link appears selected in a read-only field.

After **Make my song** the progress screen shows the four stages as the server reports them. `POST /api/songs` sent with `Accept: application/x-ndjson` (as the make page does) streams one JSON line per stage (`{"stage":"reading"}`, `takeaways`, `lyrics`, `recording`), then `{"code":"…"}` or `{"error":{"code":"…"}}`; without that header it answers `201 {"code":"…"}` as before. With the fakes the stages pass in well under a second; notes starting with `[fake-music:fail]` bring the form back with the notes and genre as they were, "We couldn't make your song this time…" and **Try again**. To see "We can't reach the server…", go offline (browser devtools, Network → Offline) and press **Make my song**; go back online and **Try again** sends the same notes and genre. If the maker closes the tab before the song is ready, no song is saved (`song_abandoned` in the log). Each saved song logs `song_ready` with its milliseconds, for the 2-minute target (REQ-7 AC5).

**Drop a document** on the make page reads a .txt or .md file in the browser (`lib/documents/`); the file itself is never sent, only its text, as the notes. Sample files to walk it are in `tests/fixtures/`: `notes-3kb.md` fills the box and shows its name with **Remove**; `notes-150.txt` then **Make my song** shows "…You have 150."; `blank.txt` shows the no-text message and `picture.png` the ".png" message, both leaving the box as it was. Any file over 10 MB shows the 10 MB message. .docx and .pdf are read from STR-9; until then they show the "We can't read" message.

| Setting | Needed |
| --- | --- |
| `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY` | always, unless `OUTSIDE_SERVICES=fake` |
| `DATABASE_URL` | always; `DATABASE_URL_UNPOOLED` where migrations run |
| `BLOB_STORE_ID` | on Vercel; locally, without it, audio is kept in `.tmp/audio/` |
| `CRON_SECRET` | in Production, 16 characters or more |
| `OUTSIDE_SERVICES` | optional; `fake` is refused when `VERCEL_ENV` is `production` |

`lib/config.ts` reads them all and stops the build or the server, naming each missing setting. `npm run build` therefore needs the settings too.

To change the database, edit `lib/db/schema.ts` and run `npm run db:generate`; never edit an existing migration.

## Tests, lint and type check

```bash
bash checks/test    # fresh in-memory test database, migrations, Vitest (unit + API), then Playwright
bash checks/lint    # ESLint, Stylelint on app/**/*.css, scripts/check-structure.mjs
bash checks/types   # tsc --noEmit, strict
```

Each script switches to Node 24 through nvm if needed and runs `npm ci` first. CI runs the same three on every pull request, plus a secret scan.

- End-to-end tests run in Chromium only, at 1280 and 390 pixels wide. That is the `projects` list in `playwright.config.ts`, the one setting shared by local QA and CI.
- `checks/test` reads the `Full tests on:` line at the top of `docs/spec.md` on every run. When it says `this computer` and the run is on GitHub Actions, end-to-end tests are skipped with a message; only the founder changes that line. `bash checks/test --plan` prints what would run.
- Tests never call Anthropic, ElevenLabs or Vercel Blob; they run with `OUTSIDE_SERVICES=fake`.

## Deploy

The app runs on Vercel. The `release` branch is production; `main` and `batch/*` branches get preview deployments; `story/**` branches do not deploy (`vercel.json`). Every deployment runs `npm run db:migrate && npm run build`, so migrations apply before new code serves. A daily cron calls `/api/cron/expire` at 08:00 UTC (the route arrives with STR-14; until then the call gets a harmless 404). `GET /api/health` returns `{ "status": "ok", "commit": "<sha>" }`, or 503 when the database cannot be reached.

### One-time setup (founder's Vercel account)

- [ ] Import the GitHub repository into Vercel; set the production branch to `release`.
- [ ] Add Neon Postgres from the Vercel Marketplace with preview branches on. It supplies `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
- [ ] Create a public Blob store and connect it to Production and Preview. It supplies `BLOB_STORE_ID`.
- [ ] Environment settings: `ANTHROPIC_API_KEY` and `ELEVENLABS_API_KEY` (Production); `OUTSIDE_SERVICES=fake` (Preview only); `CRON_SECRET`, generated, 16 characters or more (Production).
- [ ] Install the Neon CLI on the machine that runs `./release`, sign in, and set `NEON_PROJECT_ID`; confirm the `release.backup` command in `release.config` runs.
- [ ] Record the production address here, for `RELEASE_URL`: _not yet known (the free `vercel.app` address, once the project exists)_.

### Releasing and rolling back

Releases go through `./release prepare`, then `./release merge` once the founder says release (settings in `release.config`). It works through the `main`-to-`release` pull request, backs up the database with a Neon branch when migrations changed, and checks `/api/health` for the deployed commit.

To roll back, use Vercel's Instant Rollback on the last good deployment, then promote the next good deployment to resume automatic deploys. On the Hobby plan only the previous deployment can be restored. See [Vercel: Instant Rollback](https://vercel.com/docs/instant-rollback) and [Neon: branches](https://neon.com/docs/cli/branches).

## Where things live

The folder tree and the layer rules are in [docs/spec.md](docs/spec.md) and [rules/nextjs.md](rules/nextjs.md). The worked example that crosses every layer is the health check: `app/api/health/route.ts` → `lib/songs/health.ts` → `lib/db/songs.ts`, with the first migration in `drizzle/` and its tests in `tests/unit/health.test.ts`, `tests/api/health.test.ts` and `tests/e2e/baseline.spec.ts`.
