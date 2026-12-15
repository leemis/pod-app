import { log } from "@/lib/log";
import { SongError, type ErrorCode } from "@/lib/shared/errors";

// The only place route handlers build error responses (rule 27):
// the body is { error: { code } }, never a stack trace or a provider message.

const STATUS: Record<ErrorCode, number> = {
  internal: 500,
  db_unavailable: 503,
};

export function respondError(error: unknown): Response {
  if (error instanceof SongError) {
    return Response.json({ error: { code: error.code } }, { status: STATUS[error.code] });
  }
  log.error("unexpected_error", { code: "internal" });
  return Response.json({ error: { code: "internal" } }, { status: 500 });
}
