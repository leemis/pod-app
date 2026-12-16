import "server-only";
import { randomInt } from "node:crypto";
import { insertSong } from "@/lib/db/songs";
import { log } from "@/lib/log";
import { SongError } from "@/lib/shared/errors";
import { NAMED_GENRES, isGenreId, type GenreId, type NamedGenreId } from "@/lib/shared/genres";
import { checkNotes } from "@/lib/shared/notes";
import { lyricsToText } from "@/lib/shared/lyrics";
import { newLinkCode } from "./link-code";
import { writeLyrics } from "./lyrics";
import { findTakeaways } from "./takeaways";

// Making a song (docs/spec.md, "The path of one request"). The notes live only in this
// request's memory: they go to the text model and nowhere else (REQ-13 AC1).
// The lyrics are written from the takeaways (REQ-5). The track (STR-4) fills its column later.

const CODE_ATTEMPTS = 5;

export type MakeInput = { notes: string; genre: string; visitorId: string };

/** The genre the song is sung in. Surprise Me picks one of the five named genres (REQ-3 AC4). */
export function pickGenre(genre: GenreId): { genre: NamedGenreId; surprise: boolean } {
  if (genre === "surprise") return { genre: NAMED_GENRES[randomInt(NAMED_GENRES.length)], surprise: true };
  return { genre, surprise: false };
}

export async function makeSong({ notes, genre, visitorId }: MakeInput): Promise<{ code: string }> {
  const started = Date.now();
  const problem = checkNotes(notes);
  if (problem) throw new SongError(problem.code);
  if (!isGenreId(genre)) throw new SongError("genre_invalid");

  const sung = pickGenre(genre);
  const takeaways = await findTakeaways(notes);
  const lyrics = lyricsToText(await writeLyrics(takeaways, sung.genre));

  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
    const code = newLinkCode();
    const saved = await insertSong({
      code,
      genre: sung.genre,
      surprise: sung.surprise,
      takeaways,
      lyrics,
      audioUrl: "",
      makerId: visitorId,
    });
    if (saved) {
      log.info("song_made", { song: code, ms: Date.now() - started });
      return { code };
    }
  }
  log.error("song_code_taken", { code: "internal" });
  throw new SongError("internal");
}
