// Notes checks, shared by the make form and the server (REQ-1).
// Characters are counted as given: whitespace counts, and an emoji is one character.

import type { ErrorCode } from "./errors";
import { NOTES_MAX_CHARS, NOTES_MIN_CHARS } from "./limits";

// The codes come from the one list in errors.ts (BUG-14).
export type NotesProblem = { code: Extract<ErrorCode, `notes_${string}`> } & (
  | { code: "notes_empty" }
  | { code: "notes_too_short"; count: number }
  | { code: "notes_too_long"; count: number }
);

export function countChars(text: string): number {
  return Array.from(text).length;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function formatCounter(count: number): string {
  return `${formatNumber(count)} / ${formatNumber(NOTES_MAX_CHARS)}`;
}

export function checkNotes(text: string): NotesProblem | null {
  const count = countChars(text);
  if (count === 0) return { code: "notes_empty" };
  if (count < NOTES_MIN_CHARS) return { code: "notes_too_short", count };
  if (count > NOTES_MAX_CHARS) return { code: "notes_too_long", count };
  return null;
}
