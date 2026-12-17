import "server-only";
import { z } from "zod";
import { log } from "@/lib/log";
import { SongError } from "@/lib/shared/errors";
import type { NamedGenreId } from "@/lib/shared/genres";
import { LYRICS_MAX_LINES, type LyricPart } from "@/lib/shared/lyrics";
import { getTextModel } from "@/lib/services";
import { isClean } from "./clean-check";

// Writing the lyrics from the takeaways (REQ-5). Claude's reply is checked with a Zod schema before
// use (rule 22): labelled parts, at most 16 lines in all, each label and line one line of text.
// The lyrics must pass the clean check; a failed check asks for one rewrite (REQ-5 AC5).

export const LYRIC_LINE_MAX_CHARS = 120;
export const LYRIC_LABEL_MAX_CHARS = 30;

const oneLine = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^\r\n]+$/);

const Reply = z.object({
  parts: z
    .array(
      z.object({
        label: oneLine(LYRIC_LABEL_MAX_CHARS),
        lines: z.array(oneLine(LYRIC_LINE_MAX_CHARS)).min(1),
      }),
    )
    .min(1)
    .refine((parts) => parts.reduce((n, part) => n + part.lines.length, 0) <= LYRICS_MAX_LINES),
});

/** The checked lyrics from the model's reply; throws lyrics_invalid when the reply breaks the rules. */
export function checkLyrics(reply: unknown): LyricPart[] {
  const parsed = Reply.safeParse(reply);
  if (!parsed.success) throw new SongError("lyrics_invalid");
  return parsed.data.parts;
}

async function ask(takeaways: string[], genre: NamedGenreId, unclean: LyricPart[] | undefined, started: number) {
  try {
    return await getTextModel().lyrics({ takeaways, genre, unclean });
  } catch {
    // The provider's message may quote the takeaways, so only the code is logged.
    log.error("lyrics_failed", { code: "text_model_failed", ms: Date.now() - started });
    throw new SongError("text_model_failed");
  }
}

function checked(reply: unknown, started: number): LyricPart[] {
  try {
    return checkLyrics(reply);
  } catch (error) {
    if (error instanceof SongError) log.info("lyrics_rejected", { code: error.code, ms: Date.now() - started });
    throw error;
  }
}

/**
 * Asks the text model for lyrics in the genre's style, written from the takeaways, and checks them.
 * Lyrics that fail the clean check are rewritten once; a second failure throws lyrics_unclean.
 * Neither the lyrics nor the flagged words are ever logged.
 */
export async function writeLyrics(takeaways: string[], genre: NamedGenreId): Promise<LyricPart[]> {
  const started = Date.now();
  const first = checked(await ask(takeaways, genre, undefined, started), started);
  if (isClean(first)) return first;

  log.info("lyrics_unclean", { code: "lyrics_unclean", ms: Date.now() - started });
  const rewrite = checked(await ask(takeaways, genre, first, started), started);
  if (isClean(rewrite)) return rewrite;

  log.error("lyrics_unclean", { code: "lyrics_unclean", ms: Date.now() - started });
  throw new SongError("lyrics_unclean");
}
