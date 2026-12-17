// Limits shared by the browser and the server (REQ-1 AC3, AC4).

export const NOTES_MIN_CHARS = 200;
export const NOTES_MAX_CHARS = 100_000;

/** The largest document the drop area reads: 10 MB (REQ-2 AC2, AC5). */
export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
