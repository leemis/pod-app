import { afterAll, describe, expect, it } from "vitest";
import { closePool, getPool } from "@/lib/db/client";
import { SongError } from "@/lib/shared/errors";
import { getSong } from "@/lib/songs/get-song";

// getSong: what the song page shows, against the test database.

const MAKER = "abcdefabcdefabcdefabcdefabcdef12";

async function insert(code: string, ageDays: number) {
  await getPool().query(
    `insert into songs (code, genre, surprise, takeaways, lyrics, audio_url, maker_id, created_at)
     values ($1, 'christmas', true, $2, '', '', $3, now() - make_interval(days => $4))
     on conflict (code) do nothing`,
    [code, JSON.stringify(["One point.", "Two points.", "Three points."]), MAKER, ageDays],
  );
}

async function failure(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof SongError) return error.code;
    throw error;
  }
  return undefined;
}

describe("getSong", () => {
  afterAll(() => closePool());

  it("returns the genre, Surprise Me flag, time made and takeaways, and whether this browser made it", async () => {
    await insert("getSong001", 1);
    const song = await getSong("getSong001", MAKER);
    expect(song).toEqual({
      code: "getSong001",
      genre: "christmas",
      surprise: true,
      madeAt: expect.any(String),
      takeaways: ["One point.", "Two points.", "Three points."],
      isMaker: true,
    });
    expect(Number.isNaN(Date.parse(song.madeAt))).toBe(false);
    expect(JSON.stringify(song)).not.toContain(MAKER);

    expect((await getSong("getSong001", null)).isMaker).toBe(false);
    expect((await getSong("getSong001", "0".repeat(32))).isMaker).toBe(false);
  });

  it("a code that does not exist, or is not a link code, is not_found", async () => {
    expect(await failure(getSong("zzzzzzzzz9", null))).toBe("not_found");
    expect(await failure(getSong("doesnotexist", null))).toBe("not_found");
  });

  it("a song older than 90 days is not_found", async () => {
    await insert("getSong091", 91);
    expect(await failure(getSong("getSong091", MAKER))).toBe("not_found");
  });
});
