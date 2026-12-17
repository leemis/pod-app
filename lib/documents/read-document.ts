// Reads a dropped or chosen document in the browser (REQ-2). The file never leaves the device: only
// its text goes into the notes box (REQ-13 AC1, rule 5). This story reads .txt and .md; .docx and
// .pdf come with STR-9.

import { DOCUMENT_MAX_BYTES } from "@/lib/shared/limits";
import { MESSAGES } from "@/lib/shared/messages";

/** Extensions read as plain UTF-8 text. */
const TEXT_TYPES = ["txt", "md"];

/** For the file picker's accept attribute. */
export const DOCUMENT_ACCEPT = TEXT_TYPES.map((ext) => `.${ext}`).join(",");

export type DocumentProblem = { code: "file_type"; ext: string } | { code: "file_too_big" } | { code: "file_no_text" };

export type ReadOutcome = { text: string } | { problem: DocumentProblem };

/** The extension after the last dot, in lower case; "" when there is none. */
function extension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
}

/** Type, then size (REQ-2 AC2, AC4, AC5). Null when the file may be read. */
export function checkDocument(file: { name: string; size: number }): DocumentProblem | null {
  const ext = extension(file.name);
  if (!TEXT_TYPES.includes(ext)) return { code: "file_type", ext };
  if (file.size > DOCUMENT_MAX_BYTES) return { code: "file_too_big" };
  return null;
}

export function documentMessage(problem: DocumentProblem): string {
  switch (problem.code) {
    case "file_type":
      return MESSAGES.fileType(problem.ext);
    case "file_too_big":
      return MESSAGES.fileTooBig;
    case "file_no_text":
      return MESSAGES.fileNoText;
  }
}

/**
 * The file's text, with line endings as the text box shows them (\n), so the counter counts what is
 * seen. onProgress gets the share read so far, 0 to 1, for the reading bar (REQ-2 AC8).
 */
export async function readDocument(file: File, onProgress?: (fraction: number) => void): Promise<ReadOutcome> {
  const problem = checkDocument(file);
  if (problem) return { problem };

  const decoder = new TextDecoder("utf-8");
  const reader = file.stream().getReader();
  let text = "";
  let read = 0;
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    read += chunk.value.byteLength;
    text += decoder.decode(chunk.value, { stream: true });
    onProgress?.(file.size > 0 ? Math.min(1, read / file.size) : 1);
  }
  text += decoder.decode();
  onProgress?.(1);

  text = text.replace(/\r\n?/g, "\n");
  if (text.trim() === "") return { problem: { code: "file_no_text" } };
  return { text };
}

/** "3 KB" under 1 MB, otherwise "2.4 MB" (docs/mockup.html#maker-make-file). */
export function formatFileSize(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${Number(mb.toFixed(1))} MB`;
}
