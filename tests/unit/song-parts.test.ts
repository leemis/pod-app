import { describe, expect, it } from "vitest";
import { formatMadeAt } from "@/lib/shared/format-time";
import { NAMED_GENRES, genreLabel } from "@/lib/shared/genres";
import { isMaker } from "@/lib/songs/delete-song";
import { isLinkCode, newLinkCode } from "@/lib/songs/link-code";
import { pickGenre } from "@/lib/songs/make-song";
import { newVisitorId, resolveVisitor, visitorFromCookieHeader } from "@/lib/songs/visitor";

describe("link codes (REQ-8 AC2)", () => {
  it("are 10 random letters and digits", () => {
    const codes = Array.from({ length: 200 }, () => newLinkCode());
    for (const code of codes) expect(code).toMatch(/^[A-Za-z0-9]{10}$/);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("isLinkCode accepts only that form", () => {
    expect(isLinkCode("aB3dE5gH9k")).toBe(true);
    expect(isLinkCode("doesnotexist")).toBe(false);
    expect(isLinkCode("short")).toBe(false);
    expect(isLinkCode("abc-def_gh")).toBe(false);
  });
});

describe("visitor cookie (rule 25)", () => {
  it("makes a fresh id of 32 hex characters", () => {
    const a = newVisitorId();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(newVisitorId()).not.toBe(a);
  });

  it("reads a valid id from the cookie header", () => {
    const id = "0123456789abcdef0123456789abcdef";
    expect(visitorFromCookieHeader(`theme=x; visitor=${id}; other=1`)).toBe(id);
  });

  it("treats a cookie that is not 32 hex characters as no cookie", () => {
    for (const bad of ["abc", "g".repeat(32), "0".repeat(31), "0".repeat(33), ""]) {
      expect(visitorFromCookieHeader(`visitor=${bad}`)).toBeNull();
    }
    expect(visitorFromCookieHeader(null)).toBeNull();
  });

  it("sets a new HttpOnly, Secure, SameSite=Lax cookie when there is none, and none when there is one", () => {
    const fresh = resolveVisitor("visitor=abc");
    expect(fresh.id).toMatch(/^[0-9a-f]{32}$/);
    expect(fresh.setCookie).toContain(`visitor=${fresh.id}`);
    expect(fresh.setCookie).toMatch(/HttpOnly/i);
    expect(fresh.setCookie).toMatch(/Secure/i);
    expect(fresh.setCookie).toMatch(/SameSite=Lax/i);
    expect(fresh.setCookie).toMatch(/Path=\//i);

    const kept = resolveVisitor(`visitor=${fresh.id}`);
    expect(kept).toEqual({ id: fresh.id, setCookie: null });
  });
});

describe("isMaker (rule 24)", () => {
  const maker = "0123456789abcdef0123456789abcdef";
  it("is true only for the maker's own id", () => {
    expect(isMaker(maker, maker)).toBe(true);
    expect(isMaker("fedcba9876543210fedcba9876543210", maker)).toBe(false);
    expect(isMaker(null, maker)).toBe(false);
    expect(isMaker("abc", maker)).toBe(false);
  });
});

describe("genres (REQ-3 AC4)", () => {
  it("Surprise Me picks one of the five named genres and marks it", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const pick = pickGenre("surprise");
      expect(pick.surprise).toBe(true);
      expect(NAMED_GENRES).toContain(pick.genre);
      seen.add(pick.genre);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("a named genre is kept as it is", () => {
    expect(pickGenre("country")).toEqual({ genre: "country", surprise: false });
  });

  it("labels Surprise Me songs with the genre they became", () => {
    expect(genreLabel("country", false)).toBe("Country");
    expect(genreLabel("metal", true)).toBe("Surprise Me: Metal");
  });
});

describe("time made (REQ-8 AC3)", () => {
  it("reads like 'Dec 14, 2026 at 3:36 PM' in the viewer's time zone", () => {
    const made = new Date("2026-12-14T20:36:00Z");
    expect(formatMadeAt(made, "America/New_York")).toBe("Dec 14, 2026 at 3:36 PM");
    expect(formatMadeAt(made, "Asia/Tokyo")).toBe("Dec 15, 2026 at 5:36 AM");
  });
});
