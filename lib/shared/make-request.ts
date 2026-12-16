// The body of POST /api/songs, parsed before any field is used (rule 22).
// Only the shape is checked here; the notes and genre rules live in lib/songs/make-song.ts.
import { z } from "zod";

export const MakeRequest = z.object({
  notes: z.string(),
  genre: z.string(),
});

export type MakeRequest = z.infer<typeof MakeRequest>;

/** The reply when a song is made: its link code. */
export const MadeReply = z.object({ code: z.string() });

/** The reply when it is not: an error code only (rule 27). */
export const ErrorReply = z.object({ error: z.object({ code: z.string() }) });
