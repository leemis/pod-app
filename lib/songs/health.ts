import "server-only";
import { getConfig } from "@/lib/config";
import { countLiveSongs } from "@/lib/db/songs";
import { log } from "@/lib/log";
import { SongError } from "@/lib/shared/errors";

export type Health = { status: "ok"; commit: string };

/** Queries the database and reports the deployed commit; throws db_unavailable when it cannot. */
export async function checkHealth(): Promise<Health> {
  const started = Date.now();
  try {
    await countLiveSongs();
  } catch {
    // The driver's message can hold the database address, so only the code is logged.
    log.error("health_failed", { code: "db_unavailable", ms: Date.now() - started });
    throw new SongError("db_unavailable");
  }
  return { status: "ok", commit: getConfig().commit };
}
