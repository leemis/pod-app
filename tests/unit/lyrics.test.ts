import { describe, expect, it } from "vitest";
import { SongError } from "@/lib/shared/errors";
import { LYRICS_MAX_LINES, lyricsFromText, lyricsToText } from "@/lib/shared/lyrics";
import { isClean } from "@/lib/songs/clean-check";
import { checkLyrics } from "@/lib/songs/lyrics";

// STR-3, REQ-5 AC3 and AC5: at most 16 lines in labelled parts, checked against the obscenity
// English word list.

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (error) {
    if (error instanceof SongError) return error.code;
    throw error;
  }
  return undefined;
}

const lines = (n: number, from = 1) => Array.from({ length: n }, (_, i) => `Line ${i + from} of the song`);

describe("checkLyrics", () => {
  it("accepts labelled parts and returns them trimmed", () => {
    const reply = {
      parts: [
        { label: " Verse ", lines: ["  We pushed the beta back  ", "Priya's got the checklist"] },
        { label: "Chorus", lines: ["Cut that dark mode, darlin'"] },
      ],
    };
    expect(checkLyrics(reply)).toEqual([
      { label: "Verse", lines: ["We pushed the beta back", "Priya's got the checklist"] },
      { label: "Chorus", lines: ["Cut that dark mode, darlin'"] },
    ]);
  });

  it("accepts exactly 16 lines", () => {
    expect(LYRICS_MAX_LINES).toBe(16);
    const reply = { parts: [{ label: "Verse", lines: lines(8) }, { label: "Chorus", lines: lines(8, 9) }] };
    const parts = checkLyrics(reply);
    expect(parts.flatMap((p) => p.lines)).toHaveLength(16);
  });

  it("rejects 17 lines", () => {
    const reply = { parts: [{ label: "Verse", lines: lines(9) }, { label: "Chorus", lines: lines(8, 10) }] };
    expect(codeOf(() => checkLyrics(reply))).toBe("lyrics_invalid");
  });

  it("rejects lines with no part label", () => {
    expect(codeOf(() => checkLyrics({ parts: [{ label: "", lines: lines(4) }] }))).toBe("lyrics_invalid");
    expect(codeOf(() => checkLyrics({ parts: [{ label: "   ", lines: lines(4) }] }))).toBe("lyrics_invalid");
    expect(codeOf(() => checkLyrics({ parts: [{ lines: lines(4) }] }))).toBe("lyrics_invalid");
    expect(codeOf(() => checkLyrics({ lines: lines(4) }))).toBe("lyrics_invalid");
  });

  it("rejects empty lyrics, empty parts, empty lines, line breaks and the wrong shape", () => {
    expect(codeOf(() => checkLyrics({ parts: [] }))).toBe("lyrics_invalid");
    expect(codeOf(() => checkLyrics({ parts: [{ label: "Verse", lines: [] }] }))).toBe("lyrics_invalid");
    expect(codeOf(() => checkLyrics({ parts: [{ label: "Verse", lines: ["", "Two"] }] }))).toBe("lyrics_invalid");
    expect(codeOf(() => checkLyrics({ parts: [{ label: "Verse", lines: ["One\nTwo"] }] }))).toBe("lyrics_invalid");
    expect(codeOf(() => checkLyrics({ parts: [{ label: "Verse\nChorus", lines: ["One"] }] }))).toBe("lyrics_invalid");
    expect(codeOf(() => checkLyrics("Verse\nOne line"))).toBe("lyrics_invalid");
    expect(codeOf(() => checkLyrics(null))).toBe("lyrics_invalid");
  });
});

describe("isClean (obscenity English list)", () => {
  it("passes clean lyrics and fails lyrics with a swear word, however it is spelled", () => {
    expect(isClean([{ label: "Verse", lines: ["Ship it small and ship it right"] }])).toBe(true);
    expect(isClean([{ label: "Verse", lines: ["This meeting is shit"] }])).toBe(false);
    expect(isClean([{ label: "Verse", lines: ["Who the FUCK moved the launch"] }])).toBe(false);
    expect(isClean([{ label: "Verse", lines: ["sh1t, the deadline"] }])).toBe(false);
    expect(isClean([{ label: "Verse", lines: ["fuuuck the deadline"] }])).toBe(false);
  });

  it("checks the part labels too", () => {
    expect(isClean([{ label: "Shit Chorus", lines: ["All clean here"] }])).toBe(false);
  });
});

describe("stored lyrics text", () => {
  it("round-trips parts through the stored text", () => {
    const parts = [
      { label: "Verse", lines: ["One", "Two"] },
      { label: "Chorus", lines: ["Three"] },
    ];
    const text = lyricsToText(parts);
    expect(text).toBe("Verse\nOne\nTwo\n\nChorus\nThree");
    expect(lyricsFromText(text)).toEqual(parts);
  });

  it("reads empty text as no lyrics", () => {
    expect(lyricsFromText("")).toEqual([]);
  });
});
