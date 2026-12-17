import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { checkDocument, documentMessage, formatFileSize, readDocument } from "../../lib/documents/read-document";
import { DOCUMENT_MAX_BYTES } from "../../lib/shared/limits";
import { MESSAGES } from "../../lib/shared/messages";

// STR-8: reading a dropped .txt or .md file in the browser (REQ-2). docs/mockup.html#maker-make-file
// and #maker-file-error. The messages are word for word from docs/prd.md REQ-2 AC4–AC6 (rule 28).

const fixture = (name: string) => readFileSync(new URL(`../fixtures/${name}`, import.meta.url));
const file = (name: string, content: BlobPart[] | Uint8Array<ArrayBuffer>) =>
  new File(content instanceof Uint8Array ? [content] : content, name);

describe("document messages (REQ-2 AC4–AC6)", () => {
  it("another type names its extension", () => {
    expect(MESSAGES.fileType("png")).toBe("We can't read .png files. Use a .txt, .md, .docx or .pdf file.");
  });

  it("over 10 MB", () => {
    expect(MESSAGES.fileTooBig).toBe("That file is over 10 MB. Try a smaller file, or paste the text instead.");
  });

  it("no text", () => {
    expect(MESSAGES.fileNoText).toBe("We couldn't find any text in that file. If it's a scan, paste the text instead.");
  });

  it("each problem maps to its message", () => {
    expect(documentMessage({ code: "file_type", ext: "pages" })).toBe(
      "We can't read .pages files. Use a .txt, .md, .docx or .pdf file.",
    );
    expect(documentMessage({ code: "file_too_big" })).toBe(MESSAGES.fileTooBig);
    expect(documentMessage({ code: "file_no_text" })).toBe(MESSAGES.fileNoText);
  });
});

describe("checkDocument: type and size before reading (REQ-2 AC2, AC4, AC5)", () => {
  it("the limit is 10 MB", () => {
    expect(DOCUMENT_MAX_BYTES).toBe(10 * 1024 * 1024);
  });

  it("accepts .txt and .md, in any case", () => {
    expect(checkDocument({ name: "notes.txt", size: 3000 })).toBeNull();
    expect(checkDocument({ name: "notes.md", size: 3000 })).toBeNull();
    expect(checkDocument({ name: "NOTES.TXT", size: 3000 })).toBeNull();
    expect(checkDocument({ name: "Q1 sync. Final.Md", size: 3000 })).toBeNull();
  });

  it("refuses another type, naming its extension in lower case", () => {
    expect(checkDocument({ name: "picture.png", size: 100 })).toEqual({ code: "file_type", ext: "png" });
    expect(checkDocument({ name: "Notes.PAGES", size: 100 })).toEqual({ code: "file_type", ext: "pages" });
  });

  it("a file exactly 10 MB is accepted", () => {
    expect(checkDocument({ name: "big.txt", size: DOCUMENT_MAX_BYTES })).toBeNull();
  });

  it("one byte over 10 MB, or 11 MB, is too big", () => {
    expect(checkDocument({ name: "big.txt", size: DOCUMENT_MAX_BYTES + 1 })).toEqual({ code: "file_too_big" });
    expect(checkDocument({ name: "big.txt", size: 11 * 1024 * 1024 })).toEqual({ code: "file_too_big" });
  });

  it("the type is checked before the size", () => {
    expect(checkDocument({ name: "huge.png", size: 11 * 1024 * 1024 })).toEqual({ code: "file_type", ext: "png" });
  });
});

describe("readDocument (REQ-2 AC3, AC6)", () => {
  it("a 3 KB .md gives its text", async () => {
    const bytes = fixture("notes-3kb.md");
    const result = await readDocument(file("notes-3kb.md", new Uint8Array(bytes)));
    expect(result).toEqual({ text: bytes.toString("utf8").replace(/\r\n?/g, "\n") });
  });

  it("a .txt gives its text", async () => {
    const result = await readDocument(file("notes-150.txt", new Uint8Array(fixture("notes-150.txt"))));
    expect("text" in result && result.text.length).toBe(150);
  });

  it("reads UTF-8, keeping accents, dashes and emoji", async () => {
    expect(await readDocument(file("a.txt", ["Café — launch 🚀"]))).toEqual({ text: "Café — launch 🚀" });
  });

  it("line endings become \\n, as the text box shows them, and a byte-order mark is dropped", async () => {
    const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
    expect(await readDocument(file("a.txt", [bom, "one\r\ntwo\rthree\n"]))).toEqual({ text: "one\ntwo\nthree\n" });
  });

  it("an empty file has no text", async () => {
    expect(await readDocument(file("empty.txt", []))).toEqual({ problem: { code: "file_no_text" } });
  });

  it("a whitespace-only file has no text", async () => {
    const result = await readDocument(file("blank.txt", new Uint8Array(fixture("blank.txt"))));
    expect(result).toEqual({ problem: { code: "file_no_text" } });
  });

  it("checks the type and size before reading", async () => {
    expect(await readDocument(file("picture.png", new Uint8Array(fixture("picture.png"))))).toEqual({
      problem: { code: "file_type", ext: "png" },
    });
    const big = { name: "big.txt", size: DOCUMENT_MAX_BYTES + 1, stream: () => new ReadableStream() } as unknown as File;
    expect(await readDocument(big)).toEqual({ problem: { code: "file_too_big" } });
  });

  it("reports progress from 0 to 1 as it reads", async () => {
    const seen: number[] = [];
    await readDocument(file("a.txt", ["x".repeat(200_000)]), (fraction) => seen.push(fraction));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.at(-1)).toBe(1);
    expect(seen.every((f, i) => f >= 0 && f <= 1 && (i === 0 || f >= seen[i - 1]))).toBe(true);
  });
});

describe("formatFileSize (docs/mockup.html#maker-make-file)", () => {
  it("shows KB under 1 MB and MB with one decimal above", () => {
    expect(formatFileSize(3100)).toBe("3 KB");
    expect(formatFileSize(200)).toBe("1 KB");
    expect(formatFileSize(2.4 * 1024 * 1024)).toBe("2.4 MB");
    expect(formatFileSize(10 * 1024 * 1024)).toBe("10 MB");
  });
});
