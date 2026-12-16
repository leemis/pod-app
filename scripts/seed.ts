// Sample data for local work. Run with `npm run seed`; refuses to run on Vercel.
// Each later story extends it so a person can walk that story's journey.
import { isOnVercel } from "@/lib/config";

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

  try {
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
        audioUrl: "/api/dev/audio/sample0001.mp3",
        makerId: SAMPLE_MAKER,
      },
      {
        code: "sample0002",
        genre: "country",
        surprise: true,
        takeaways: ["Songs last 90 days.", "Only the maker can delete a song.", "Notes are never stored."],
        lyrics: "Verse\nNinety days and then it's gone\n\nChorus\nOnly the maker sings along",
        audioUrl: "/api/dev/audio/sample0002.mp3",
        makerId: SAMPLE_MAKER,
      },
      // STR-2: two songs to walk the song page, at /s/launchsync and /s/surprise01.
      // Lyrics and audio stay empty until STR-3 and STR-4.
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
        lyrics: "",
        audioUrl: "",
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
        lyrics: "",
        audioUrl: "",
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
