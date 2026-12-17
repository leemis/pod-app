// Sample data for local work. Run with `npm run seed`; refuses to run on Vercel.
// Each later story extends it so a person can walk that story's journey.
import { readFile } from "node:fs/promises";
import { isOnVercel } from "@/lib/config";
import { lyricsToText } from "@/lib/shared/lyrics";

const SAMPLE_MAKER = "0".repeat(32); // a visitor id no real browser holds

async function main(): Promise<number> {
  if (isOnVercel()) {
    process.stderr.write("seed: refused. VERCEL or VERCEL_ENV is set; sample data is for local databases only.\n");
    return 1;
  }

  // Loaded only after the check, so a refused run never opens a database connection.
  const { closePool } = await import("@/lib/db/client");
  const { insertSongs } = await import("@/lib/db/songs");
  const { log } = await import("@/lib/log");
  const { getAudioStore } = await import("@/lib/services");
  const { FAKE_TRACK_PATH } = await import("@/lib/services/music");

  try {
    // STR-4: every sample song plays the fixture MP3 (62 seconds of silence), kept in the audio
    // store: .tmp/audio/ locally.
    const fixture = new Uint8Array(await readFile(FAKE_TRACK_PATH));
    const store = getAudioStore();
    const audio = (code: string) => store.put(`${code}.mp3`, fixture);

    await insertSongs([
      {
        code: "sample0001",
        genre: "pop",
        surprise: false,
        takeaways: [
          "Ship the smallest version that works.",
          "Tests come first, then the code.",
          "Every setting lives in one place.",
        ],
        lyrics: "Verse\nShip it small and ship it right\n\nChorus\nTests first, then the code tonight",
        audioUrl: await audio("sample0001"),
        makerId: SAMPLE_MAKER,
      },
      {
        code: "sample0002",
        genre: "country",
        surprise: true,
        takeaways: ["Songs last 90 days.", "Only the maker can delete a song.", "Notes are never stored."],
        lyrics: "Verse\nNinety days and then it's gone\n\nChorus\nOnly the maker sings along",
        audioUrl: await audio("sample0002"),
        makerId: SAMPLE_MAKER,
      },
      // STR-2 and STR-3: two songs to walk the song page and its lyrics, at /s/launchsync and
      // /s/surprise01.
      {
        code: "launchsync",
        genre: "country",
        surprise: false,
        takeaways: [
          "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
          "Priya owns the onboarding checklist; the first draft is due Friday.",
          "Support gets a shared inbox before launch day.",
          "Dark mode is cut from this release.",
          "Next sync is Tuesday at 10:00 AM.",
        ],
        lyrics: lyricsToText([
          {
            label: "Verse",
            lines: [
              "Forty minutes in the meeting room, the coffee running cold,",
              "We pushed the beta back a bit so the payments fix can hold.",
              "February third, that's the day we let it ride,",
              "Priya's got the checklist, draft by Friday, side by side.",
            ],
          },
          {
            label: "Chorus",
            lines: [
              "So cut that dark mode, darlin', it'll keep another year,",
              "Support gets a shared inbox before the launch day's here.",
              "Tuesday, ten AM, we'll gather 'round again,",
              "Same old meeting, same old friends.",
            ],
          },
          { label: "Outro", lines: ["February third — y'all, write it down."] },
        ]),
        audioUrl: await audio("launchsync"),
        makerId: SAMPLE_MAKER,
      },
      {
        code: "surprise01",
        genre: "metal",
        surprise: true,
        takeaways: [
          "The lecture covers three causes of the 1929 crash.",
          "Margin buying made losses spread fast.",
          "The essay on bank runs is due in two weeks.",
        ],
        lyrics: lyricsToText([
          {
            label: "Verse",
            lines: [
              "Nineteen twenty-nine, the market's on fire,",
              "Three causes of the crash, the lecture lit the pyre.",
              "Buying on the margin, the losses spread so fast,",
            ],
          },
          {
            label: "Chorus",
            lines: ["Bank runs! Two weeks to write!", "The essay's due, we fight tonight!"],
          },
        ]),
        audioUrl: await audio("surprise01"),
        makerId: SAMPLE_MAKER,
      },
    ]);
    log.info("seed_done");
    return 0;
  } finally {
    await closePool();
  }
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    process.stderr.write(`seed: failed. ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  },
);
