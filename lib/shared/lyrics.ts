// Lyrics as labelled parts (REQ-5 AC3), and the text they are stored as in songs.lyrics:
// each part is its label on one line, then its lines; parts are separated by a blank line.

/** About what fits in 60 seconds of singing (REQ-5 AC3). */
export const LYRICS_MAX_LINES = 16;

export type LyricPart = { label: string; lines: string[] };

export function lyricsToText(parts: LyricPart[]): string {
  return parts.map((part) => [part.label, ...part.lines].join("\n")).join("\n\n");
}

/** The parts in stored lyrics text; empty text (a song made before lyrics existed) has none. */
export function lyricsFromText(text: string): LyricPart[] {
  const parts: LyricPart[] = [];
  for (const block of text.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    const [label, ...lines] = block.split("\n").map((line) => line.trim());
    const kept = lines.filter((line) => line !== "");
    if (label && kept.length > 0) parts.push({ label, lines: kept });
  }
  return parts;
}
