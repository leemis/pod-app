// Every failure code lib/songs may throw. Adding a failure means adding a code here
// (rules/nextjs.md rule 26). app/api/_respond.ts maps each code to a status.

export const ERROR_CODES = [
  "internal",
  "db_unavailable",
  // The request
  "bad_request",
  "forbidden_origin",
  // The notes and genre (REQ-1, REQ-3); lib/shared/notes.ts uses the three notes codes.
  "notes_empty",
  "notes_too_short",
  "notes_too_long",
  "genre_invalid",
  // The takeaways (REQ-4)
  "no_takeaways",
  "takeaways_invalid",
  "text_model_failed",
  // The lyrics (REQ-5): the reply broke the rules, or both attempts failed the clean check
  "lyrics_invalid",
  "lyrics_unclean",
  // The track (REQ-6): the music service failed, or storing the MP3 failed
  "music_failed",
  "audio_upload_failed",
  // Song links (REQ-11 AC4)
  "not_found",
  // The maker left before the song was ready, so it is not made (PRD Assumptions)
  "abandoned",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export class SongError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode) {
    super(code);
    this.name = "SongError";
    this.code = code;
  }
}

export function isErrorCode(value: unknown): value is ErrorCode {
  return ERROR_CODES.some((code) => code === value);
}
