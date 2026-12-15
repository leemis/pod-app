import "server-only";
import { count, gt, sql } from "drizzle-orm";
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

/** Inserts songs, leaving any whose link code already exists. */
export async function insertSongs(rows: NewSong[]): Promise<void> {
  if (rows.length === 0) return;
  await getDb().insert(songs).values(rows).onConflictDoNothing({ target: songs.code });
}
