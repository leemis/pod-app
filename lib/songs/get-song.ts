import "server-only";
import { findLiveSong } from "@/lib/db/songs";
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
    isMaker: isMaker(visitorId, song.makerId),
  };
}
