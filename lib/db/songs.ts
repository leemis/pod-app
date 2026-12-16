import "server-only";
import { and, count, eq, gt, sql } from "drizzle-orm";
import { getDb } from "./client";
import { songs } from "./schema";

// The only file that queries the songs table (rule 17). Every read keeps the 90-day condition.

export type NewSong = typeof songs.$inferInsert;

const live = gt(songs.createdAt, sql`now() - interval '90 days'`);

/** Songs younger than 90 days. The health check uses it to prove the database and migrations. */
export async function countLiveSongs(): Promise<number> {
  const [row] = await getDb().select({ n: count() }).from(songs).where(live);
  return row?.n ?? 0;
}

/** Inserts one song. False when its link code is already taken, so the caller can pick another. */
export async function insertSong(row: NewSong): Promise<boolean> {
  const inserted = await getDb()
    .insert(songs)
    .values(row)
    .onConflictDoNothing({ target: songs.code })
    .returning({ code: songs.code });
  return inserted.length === 1;
}

export type LiveSong = Pick<
  typeof songs.$inferSelect,
  "code" | "genre" | "surprise" | "takeaways" | "lyrics" | "audioUrl" | "makerId" | "createdAt"
>;

/** The song with this link code, if it is younger than 90 days. */
export async function findLiveSong(code: string): Promise<LiveSong | undefined> {
  const [row] = await getDb()
    .select({
      code: songs.code,
      genre: songs.genre,
      surprise: songs.surprise,
      takeaways: songs.takeaways,
      lyrics: songs.lyrics,
      audioUrl: songs.audioUrl,
      makerId: songs.makerId,
      createdAt: songs.createdAt,
    })
    .from(songs)
    .where(and(eq(songs.code, code), live))
    .limit(1);
  return row;
}

/** Inserts songs, leaving any whose link code already exists. */
export async function insertSongs(rows: NewSong[]): Promise<void> {
  if (rows.length === 0) return;
  await getDb().insert(songs).values(rows).onConflictDoNothing({ target: songs.code });
}
