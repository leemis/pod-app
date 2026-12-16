import "server-only";
import { timingSafeEqual } from "node:crypto";
import { readVisitorId } from "./visitor";

// Deleting a song arrives in STR-12. isMaker lives here from STR-2 on: it is the only code that
// compares a visitor id with a song's maker (rule 24); getSong and deleting both call it.

export function isMaker(visitorId: string | null, makerId: string): boolean {
  const visitor = readVisitorId(visitorId);
  if (!visitor || visitor.length !== makerId.length) return false;
  return timingSafeEqual(Buffer.from(visitor), Buffer.from(makerId));
}
