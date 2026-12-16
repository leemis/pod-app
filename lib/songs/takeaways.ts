import "server-only";
import { z } from "zod";
import { log } from "@/lib/log";
import { SongError } from "@/lib/shared/errors";
import { getTextModel } from "@/lib/services";

// Turning notes into takeaways (REQ-4). Claude's reply is checked with a Zod schema before use
// (rule 22): 3 to 5 takeaways, each one line of at most 120 characters, no two the same.

export const TAKEAWAYS_MIN = 3;
export const TAKEAWAYS_MAX = 5;
export const TAKEAWAY_MAX_CHARS = 120;

const Reply = z.object({
  takeaways: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(TAKEAWAY_MAX_CHARS)
        .regex(/^[^\r\n]+$/),
    )
    .max(TAKEAWAYS_MAX),
});

/** Two takeaways are the same when they match ignoring case, spacing and final punctuation. */
function sameKey(takeaway: string): string {
  return takeaway
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[\s.!?]+$/, "");
}

/**
 * The checked takeaways from the model's reply. Throws no_takeaways when fewer than 3 are found
 * (REQ-4 AC5) and takeaways_invalid when the reply breaks the rules.
 */
export function checkTakeaways(reply: unknown): string[] {
  const parsed = Reply.safeParse(reply);
  if (!parsed.success) throw new SongError("takeaways_invalid");
  const takeaways = parsed.data.takeaways;
  if (new Set(takeaways.map(sameKey)).size !== takeaways.length) throw new SongError("takeaways_invalid");
  if (takeaways.length < TAKEAWAYS_MIN) throw new SongError("no_takeaways");
  return takeaways;
}

/** Asks the text model for the notes' takeaways and checks them. The notes are never logged. */
export async function findTakeaways(notes: string): Promise<string[]> {
  const started = Date.now();
  let reply: unknown;
  try {
    reply = await getTextModel().takeaways(notes);
  } catch {
    // The provider's message may quote the notes, so only the code is logged.
    log.error("takeaways_failed", { code: "text_model_failed", ms: Date.now() - started });
    throw new SongError("text_model_failed");
  }
  try {
    return checkTakeaways(reply);
  } catch (error) {
    if (error instanceof SongError) {
      log.info("takeaways_rejected", { code: error.code, ms: Date.now() - started });
    }
    throw error;
  }
}
