// Every message shown to users, word for word from docs/prd.md (rule 28, REQ-11).

import type { NotesProblem } from "./notes";
import { formatNumber } from "./notes";

export const MESSAGES = {
  notesHint: "Paste meeting notes, a doc, anything long and messy. At least 200 characters.",
  notesEmpty: "Paste your notes or drop in a document to get started.",
  notesTooShort: (count: number) =>
    `Add a bit more — we need at least 200 characters to find the takeaways. You have ${formatNumber(count)}.`,
  notesTooLong: (count: number) =>
    `That's ${formatNumber(count)} characters. The limit is 100,000 — trim it, or split it into two songs.`,
  genreMissing: "Pick a genre for your song.",
} as const;

export function notesMessage(problem: NotesProblem): string {
  switch (problem.code) {
    case "notes_empty":
      return MESSAGES.notesEmpty;
    case "notes_too_short":
      return MESSAGES.notesTooShort(problem.count);
    case "notes_too_long":
      return MESSAGES.notesTooLong(problem.count);
  }
}
