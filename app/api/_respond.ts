import { log } from "@/lib/log";
import { SongError, type ErrorCode } from "@/lib/shared/errors";

// The only place route handlers build error responses (rule 27):
// the body is { error: { code } }, never a stack trace or a provider message.

const STATUS: Record<ErrorCode, number> = {
  internal: 500,
  db_unavailable: 503,
  bad_request: 400,
  forbidden_origin: 403,
  notes_empty: 400,
  notes_too_short: 400,
  notes_too_long: 400,
  genre_invalid: 400,
  no_takeaways: 400,
  takeaways_invalid: 500,
  text_model_failed: 500,
  lyrics_invalid: 500,
  lyrics_unclean: 500,
  music_failed: 500,
  audio_upload_failed: 500,
  not_found: 404,
  // Nobody reads it: the maker has gone. 499 is the usual "client closed the request".
  abandoned: 499,
};

function errorCode(error: unknown): ErrorCode {
  if (error instanceof SongError) return error.code;
  log.error("unexpected_error", { code: "internal" });
  return "internal";
}

export function respondError(error: unknown): Response {
  const code = errorCode(error);
  return Response.json({ error: { code } }, { status: STATUS[code] });
}

/** The last line of a make's stream when it fails: { error: { code } }, like the JSON reply. */
export function errorEvent(error: unknown): { error: { code: ErrorCode } } {
  return { error: { code: errorCode(error) } };
}

/**
 * Rule 21: a POST or DELETE whose Origin header is missing, or names a host other than the
 * request's own, is refused before any other work. The same comparison Next.js makes for
 * Server Actions: Origin's host against X-Forwarded-Host, else Host.
 */
export function refuseCrossSite(request: Request): Response | null {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let originHost: string | null = null;
  try {
    originHost = origin ? new URL(origin).host : null;
  } catch {
    log.info("request_refused", { code: "forbidden_origin" });
  }
  if (originHost && host && originHost === host) return null;
  return respondError(new SongError("forbidden_origin"));
}
