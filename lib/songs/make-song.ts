import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { insertSong } from "@/lib/db/songs";
import { log } from "@/lib/log";
import { getAudioStore, getMusic } from "@/lib/services";
import type { MusicRequest } from "@/lib/services/music";
import { SongError } from "@/lib/shared/errors";
import { NAMED_GENRES, isGenreId, type GenreId, type NamedGenreId } from "@/lib/shared/genres";
import { checkNotes } from "@/lib/shared/notes";
import { lyricsToText, type LyricPart } from "@/lib/shared/lyrics";
import type { StageId } from "@/lib/shared/stream-events";
import { newLinkCode } from "./link-code";
import { writeLyrics } from "./lyrics";
import { findTakeaways } from "./takeaways";

// Making a song (docs/spec.md, "The path of one request"). The notes live only in this
// request's memory: they go to the text model and nowhere else (REQ-13 AC1).
// The lyrics are written from the takeaways (REQ-5), the track is recorded from the lyrics (REQ-6)
// and stored, and only then is the song saved: a failure leaves no song row.

const CODE_ATTEMPTS = 5;

/** The track's length: about 60 seconds (REQ-6 AC1). The service keeps to the part lengths. */
export const TRACK_MS = 60_000;

export type MakeInput = { notes: string; genre: string; visitorId: string };

/** The genre the song is sung in. Surprise Me picks one of the five named genres (REQ-3 AC4). */
export function pickGenre(genre: GenreId): { genre: NamedGenreId; surprise: boolean } {
  if (genre === "surprise") return { genre: NAMED_GENRES[randomInt(NAMED_GENRES.length)], surprise: true };
  return { genre, surprise: false };
}

/**
 * The request to the music service: every lyric part with a length in whole milliseconds, shared
 * by line count and adding up to exactly 60 seconds. With at most 16 lines each part gets at least
 * 3.75 seconds, above the service's 3-second minimum.
 */
export function musicRequest(parts: LyricPart[], genre: NamedGenreId): MusicRequest {
  const totalLines = parts.reduce((sum, p) => sum + p.lines.length, 0);
  let given = 0;
  const sections = parts.map((part, i) => {
    const durationMs =
      i === parts.length - 1 ? TRACK_MS - given : Math.floor((TRACK_MS * part.lines.length) / totalLines);
    given += durationMs;
    return { label: part.label, lines: part.lines, durationMs };
  });
  return { genre, sections };
}

async function recordTrack(parts: LyricPart[], genre: NamedGenreId): Promise<Uint8Array> {
  const started = Date.now();
  try {
    const audio = await getMusic().compose(musicRequest(parts, genre));
    log.info("track_recorded", { ms: Date.now() - started });
    return audio;
  } catch {
    log.error("music_failed", { code: "music_failed", ms: Date.now() - started });
    throw new SongError("music_failed");
  }
}

/** Stores the MP3 under a random name, unrelated to the notes or the link code. */
async function storeTrack(audio: Uint8Array): Promise<string> {
  try {
    return await getAudioStore().put(`${randomBytes(16).toString("hex")}.mp3`, audio);
  } catch {
    log.error("audio_upload_failed", { code: "audio_upload_failed" });
    throw new SongError("audio_upload_failed");
  }
}

/**
 * onStage hears each stage as it starts (REQ-7 AC1). signal is aborted when the maker leaves:
 * the make stops at the next stage and no song is saved (PRD Assumptions).
 */
export type MakeProgress = { onStage?: (stage: StageId) => void; signal?: AbortSignal };

export async function makeSong(
  { notes, genre, visitorId }: MakeInput,
  { onStage, signal }: MakeProgress = {},
): Promise<{ code: string }> {
  const started = Date.now();
  const stillWanted = () => {
    if (!signal?.aborted) return;
    log.info("song_abandoned", { ms: Date.now() - started });
    throw new SongError("abandoned");
  };
  const begin = (stage: StageId) => {
    stillWanted();
    onStage?.(stage);
  };

  begin("reading");
  const problem = checkNotes(notes);
  if (problem) throw new SongError(problem.code);
  if (!isGenreId(genre)) throw new SongError("genre_invalid");

  const sung = pickGenre(genre);
  begin("takeaways");
  const takeaways = await findTakeaways(notes);
  begin("lyrics");
  const parts = await writeLyrics(takeaways, sung.genre);
  begin("recording");
  const audio = await recordTrack(parts, sung.genre);
  stillWanted();
  const audioUrl = await storeTrack(audio);
  const lyrics = lyricsToText(parts);

  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
    stillWanted();
    const code = newLinkCode();
    const saved = await insertSong({
      code,
      genre: sung.genre,
      surprise: sung.surprise,
      takeaways,
      lyrics,
      audioUrl,
      makerId: visitorId,
    });
    if (saved) {
      // Measures REQ-7 AC5 (95% within 2 minutes) in production.
      log.info("song_ready", { song: code, ms: Date.now() - started });
      return { code };
    }
  }
  log.error("song_code_taken", { code: "internal" });
  throw new SongError("internal");
}
