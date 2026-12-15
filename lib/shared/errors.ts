// Every failure code lib/songs may throw. Adding a failure means adding a code here
// (rules/nextjs.md rule 26). app/api/_respond.ts maps each code to a status.

export const ERROR_CODES = ["internal", "db_unavailable"] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export class SongError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode) {
    super(code);
    this.name = "SongError";
    this.code = code;
  }
}
