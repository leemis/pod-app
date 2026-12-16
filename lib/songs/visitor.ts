import "server-only";
import { randomBytes } from "node:crypto";

// The visitor cookie (rule 25): a random 128-bit id, written as 32 hex characters. It is made
// only here, never shown, returned or logged. Any other cookie value is treated as no cookie.

export const VISITOR_COOKIE = "visitor";
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;
const VISITOR_ID = /^[0-9a-f]{32}$/;

export function newVisitorId(): string {
  return randomBytes(16).toString("hex");
}

/** A cookie value that is a visitor id, or null. */
export function readVisitorId(value: string | null | undefined): string | null {
  return value && VISITOR_ID.test(value) ? value : null;
}

/** The visitor id from a request's Cookie header, or null. */
export function visitorFromCookieHeader(header: string | null): string | null {
  if (!header) return null;
  for (const pair of header.split(";")) {
    const at = pair.indexOf("=");
    if (at === -1 || pair.slice(0, at).trim() !== VISITOR_COOKIE) continue;
    return readVisitorId(pair.slice(at + 1).trim());
  }
  return null;
}

function setCookieHeader(id: string): string {
  return `${VISITOR_COOKIE}=${id}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; HttpOnly; Secure; SameSite=Lax`;
}

/** This request's visitor id, and the Set-Cookie value to send when the browser had none. */
export function resolveVisitor(cookieHeader: string | null): { id: string; setCookie: string | null } {
  const existing = visitorFromCookieHeader(cookieHeader);
  if (existing) return { id: existing, setCookie: null };
  const id = newVisitorId();
  return { id, setCookie: setCookieHeader(id) };
}
