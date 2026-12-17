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
  // REQ-4 AC5
  noTakeaways: "We couldn't find clear takeaways in this text. Try notes with a few decisions or action items.",
  // REQ-11 AC2: the server answered with an error
  makeFailed: "We couldn't make your song this time. Your notes are still here — try again.",
  // REQ-11 AC1: no answer, or the device is offline
  offline: "We can't reach the server. Check your connection and try again.",
  // REQ-11 AC4, split into the page's heading and its line, as in the mockup
  notFoundTitle: "We can't find this song",
  notFoundBody: "The link may be mistyped, or the song is no longer available.",
  // REQ-11 AC5
  audioFailed: "The song didn't load.",
  tryAgain: "Try again",
  // REQ-9 AC1: the toast after Copy link
  linkCopied: "Link copied",
  // REQ-9 AC2: the field shown when the browser blocks copying
  copyBlocked: "Copy this link to share your song.",
  // REQ-2 AC4–AC6: a dropped document that can't be read
  fileType: (ext: string) => `We can't read .${ext} files. Use a .txt, .md, .docx or .pdf file.`,
  fileTooBig: "That file is over 10 MB. Try a smaller file, or paste the text instead.",
  fileNoText: "We couldn't find any text in that file. If it's a scan, paste the text instead.",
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
