import "server-only";
import { findLiveSong } from "@/lib/db/songs";
import { readLocalAudio } from "@/lib/services";
import { SongError } from "@/lib/shared/errors";
import { isNamedGenreId, type NamedGenreId } from "@/lib/shared/genres";
import { lyricsFromText, type LyricPart } from "@/lib/shared/lyrics";
import { isMaker } from "./delete-song";
import { isLinkCode } from "./link-code";

// What a song page shows (REQ-8 AC3), and whether this browser made the song (REQ-8 AC7).
// The maker's id itself is never returned.

export type SongView = {
  code: string;
  genre: NamedGenreId;
  surprise: boolean;
  /** Time made, ISO 8601; the page shows it in the viewer's time zone. */
  madeAt: string;
  takeaways: string[];
  /** The lyrics in labelled parts (REQ-5 AC3); absent for a song stored without lyrics. */
  lyrics?: LyricPart[];
  /** The MP3's address; absent for a song stored without audio, which the player shows as not loaded. */
  audioUrl?: string;
  isMaker: boolean;
};

/** Whether a song page exists for this link code: proxy.ts answers 404 before the page streams. */
export async function songExists(code: string): Promise<boolean> {
  if (!isLinkCode(code)) return false;
  const song = await findLiveSong(code);
  return song !== undefined && isNamedGenreId(song.genre);
}

/** The song for this link code; throws not_found when there is none, or it is over 90 days old. */
export async function getSong(code: string, visitorId: string | null): Promise<SongView> {
  if (!isLinkCode(code)) throw new SongError("not_found");
  const song = await findLiveSong(code);
  if (!song || !isNamedGenreId(song.genre)) throw new SongError("not_found");
  const lyrics = lyricsFromText(song.lyrics);
  return {
    code: song.code,
    genre: song.genre,
    surprise: song.surprise,
    madeAt: song.createdAt.toISOString(),
    takeaways: song.takeaways,
    ...(lyrics.length > 0 ? { lyrics } : {}),
    ...(song.audioUrl ? { audioUrl: song.audioUrl } : {}),
    isMaker: isMaker(visitorId, song.makerId),
  };
}

/**
 * A locally stored MP3, for app/api/dev/audio/[name]/route.ts. Throws not_found when the audio
 * store is Blob, the name is not a plain .mp3 file name, or there is no such file.
 */
export async function getLocalAudio(name: string): Promise<Uint8Array> {
  const audio = await readLocalAudio(name);
  if (!audio) throw new SongError("not_found");
  return audio;
}
