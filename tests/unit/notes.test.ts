import { describe, expect, it } from "vitest";

import { GENRES, isGenreId } from "@/lib/shared/genres";
import { NOTES_MAX_CHARS, NOTES_MIN_CHARS } from "@/lib/shared/limits";
import { MESSAGES, notesMessage } from "@/lib/shared/messages";
import { checkNotes, countChars, formatCounter } from "@/lib/shared/notes";

// STR-1: the notes checks live in lib/shared so the server can reuse them (REQ-1, REQ-3).

const text = (n: number, ch = "a") => ch.repeat(n);

describe("limits", () => {
  it("holds notes to 200–100,000 characters (REQ-1 AC3, AC4)", () => {
    expect(NOTES_MIN_CHARS).toBe(200);
    expect(NOTES_MAX_CHARS).toBe(100_000);
  });
});

describe("countChars and formatCounter (REQ-1 AC5)", () => {
  it("counts 1,234 pasted characters as '1,234 / 100,000'", () => {
    expect(countChars(text(1234))).toBe(1234);
    expect(formatCounter(countChars(text(1234)))).toBe("1,234 / 100,000");
  });

  it("reads '0 / 100,000' when empty and uses comma thousands", () => {
    expect(formatCounter(0)).toBe("0 / 100,000");
    expect(formatCounter(999)).toBe("999 / 100,000");
    expect(formatCounter(38412)).toBe("38,412 / 100,000");
    expect(formatCounter(100001)).toBe("100,001 / 100,000");
  });

  it("counts characters as given: whitespace and line breaks count, an emoji is one character", () => {
    expect(countChars("  a\n b\t ")).toBe(8);
    expect(countChars("🎵🎵")).toBe(2);
  });
});

describe("checkNotes", () => {
  it("reports an empty box (REQ-1 AC2)", () => {
    expect(checkNotes("")).toEqual({ code: "notes_empty" });
  });

  it("reports 84 characters as too short with the count (REQ-1 AC3)", () => {
    expect(checkNotes(text(84))).toEqual({ code: "notes_too_short", count: 84 });
  });

  it("reports 100,001 characters as too long with the count (REQ-1 AC4)", () => {
    expect(checkNotes(text(100_001))).toEqual({ code: "notes_too_long", count: 100_001 });
  });

  it("accepts exactly 200 and exactly 100,000 characters", () => {
    expect(checkNotes(text(200))).toBeNull();
    expect(checkNotes(text(100_000))).toBeNull();
  });

  it("rejects 199 characters", () => {
    expect(checkNotes(text(199))).toEqual({ code: "notes_too_short", count: 199 });
  });

  it("accepts 250 characters of symbols, line breaks and odd spacing (REQ-1 AC6)", () => {
    const messy = "#$%^&*()  \n\n\t  ~~ -- !!! ??? <> {} [] |\\ ''\"\" ;: ,. @@ \r\n   ".repeat(10).slice(0, 250);
    expect(countChars(messy)).toBe(250);
    expect(checkNotes(messy)).toBeNull();
  });
});

describe("messages, word for word from the PRD", () => {
  it("has the four field errors", () => {
    expect(notesMessage({ code: "notes_empty" })).toBe("Paste your notes or drop in a document to get started.");
    expect(notesMessage({ code: "notes_too_short", count: 84 })).toBe(
      "Add a bit more — we need at least 200 characters to find the takeaways. You have 84.",
    );
    expect(notesMessage({ code: "notes_too_long", count: 100_001 })).toBe(
      "That's 100,001 characters. The limit is 100,000 — trim it, or split it into two songs.",
    );
    expect(MESSAGES.genreMissing).toBe("Pick a genre for your song.");
  });

  it("has the notes hint (REQ-1 AC1)", () => {
    expect(MESSAGES.notesHint).toBe("Paste meeting notes, a doc, anything long and messy. At least 200 characters.");
  });
});

describe("genres (REQ-3 AC1)", () => {
  it("lists the six genres in order", () => {
    expect(GENRES.map((g) => g.name)).toEqual(["Country", "Pop", "Metal", "Rock", "Christmas", "Surprise Me"]);
    expect(new Set(GENRES.map((g) => g.id)).size).toBe(6);
  });

  it("knows a genre id from anything else", () => {
    for (const g of GENRES) expect(isGenreId(g.id)).toBe(true);
    expect(isGenreId("jazz")).toBe(false);
    expect(isGenreId(null)).toBe(false);
    expect(isGenreId("")).toBe(false);
  });
});
