import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { closePool, getPool } from "@/lib/db/client";
import { lyricsFromText } from "@/lib/shared/lyrics";
import { isClean } from "@/lib/songs/clean-check";
import { getSong } from "@/lib/songs/get-song";

// STR-3: lyrics in the chosen genre, clean (REQ-5), through POST /api/songs and getSong, against the
// test database and the fake text model. The fake reads a [fake-lyrics:...] marker in the takeaways;
// without a [fake-takeaways:N] marker the takeaways are the first sentences of the notes, so a
// marker at the start of the notes reaches the lyrics.

const SITE = "http://localhost:3000";

const NOTES = [
  "Q1 launch sync, Dec 14.",
  "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
  "Priya owns the onboarding checklist and the first draft is due Friday.",
  "Support gets a shared inbox before launch day.",
  "Dark mode is cut from this release.",
  "Next sync is Tuesday at 10 AM.",
].join(" ");

const SWEARING_NOTES = [
  "This fucking launch slipped again, what a shit show.",
  "The damn beta moves to Feb 3, fuck it, QA needs the time.",
  "Priya owns the bullshit onboarding checklist, due Friday.",
  "Support gets a shared inbox, about fucking time.",
  "Dark mode is cut, the asshole feature never worked anyway.",
].join(" ");

const withMarker = (marker: string) => `${marker} ${NOTES}`;

function post(body: unknown): Promise<Response> {
  return import("@/app/api/songs/route").then(({ POST }) =>
    POST(
      new Request(`${SITE}/api/songs`, {
        method: "POST",
        headers: { "content-type": "application/json", host: "localhost:3000", origin: SITE },
        body: JSON.stringify(body),
      }),
    ),
  );
}

async function rowCount(): Promise<number> {
  const { rows } = await getPool().query("select count(*)::int as n from songs");
  return rows[0].n;
}

async function storedLyrics(code: string): Promise<string> {
  const { rows } = await getPool().query("select lyrics from songs where code = $1", [code]);
  return rows[0].lyrics;
}

function quietLogs() {
  const out = vi.spyOn(console, "log").mockImplementation(() => {});
  const err = vi.spyOn(console, "error").mockImplementation(() => {});
  return () => [...out.mock.calls, ...err.mock.calls].map((c) => c.map(String).join(" ")).join("\n");
}

describe("lyrics (STR-3)", () => {
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => closePool());

  it("a Rock song stores lyrics in labelled parts, at most 16 lines, and getSong returns them", async () => {
    const logs = quietLogs();
    const res = await post({ notes: NOTES, genre: "rock" });
    expect(res.status).toBe(201);
    const { code } = await res.json();

    const parts = lyricsFromText(await storedLyrics(code));
    expect(parts.length).toBeGreaterThan(0);
    for (const part of parts) {
      expect(part.label.trim()).not.toBe("");
      expect(part.lines.length).toBeGreaterThan(0);
    }
    expect(parts.flatMap((p) => p.lines).length).toBeLessThanOrEqual(16);

    const song = await getSong(code, null);
    expect(song.lyrics).toEqual(parts);

    // Lyrics are never logged.
    expect(logs()).not.toContain(parts[0].lines[0]);
  });

  it("exactly 16 lines are accepted", async () => {
    quietLogs();
    const res = await post({ notes: withMarker("[fake-lyrics:16]"), genre: "pop" });
    expect(res.status).toBe(201);
    const parts = lyricsFromText(await storedLyrics((await res.json()).code));
    expect(parts.flatMap((p) => p.lines)).toHaveLength(16);
  });

  for (const [marker, what] of [
    ["[fake-lyrics:17]", "17 lines"],
    ["[fake-lyrics:nolabel]", "lines with no part label"],
  ]) {
    it(`${what} from the model: rejected, an error code only, and no song`, async () => {
      quietLogs();
      const before = await rowCount();
      const res = await post({ notes: withMarker(marker), genre: "country" });
      expect(res.status).toBe(500);
      const text = await res.text();
      expect(JSON.parse(text)).toEqual({ error: { code: "lyrics_invalid" } });
      expect(await rowCount()).toBe(before);
    });
  }

  it("first lyrics with a swear word, clean rewrite: the rewrite is stored", async () => {
    const logs = quietLogs();
    const res = await post({ notes: withMarker("[fake-lyrics:swear-once]"), genre: "metal" });
    expect(res.status).toBe(201);
    const text = await storedLyrics((await res.json()).code);
    const parts = lyricsFromText(text);
    expect(parts.length).toBeGreaterThan(0);
    expect(isClean(parts)).toBe(true);
    expect(text).toContain("clean rewrite");
    expect(logs()).not.toMatch(/shit/i);
  });

  it("both attempts with a swear word: an error code, no song, and nothing about the word in logs", async () => {
    const logs = quietLogs();
    const before = await rowCount();
    const res = await post({ notes: withMarker("[fake-lyrics:swear-always]"), genre: "christmas" });
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ error: { code: "lyrics_unclean" } });
    expect(text).not.toMatch(/shit/i);
    expect(await rowCount()).toBe(before);
    const lines = logs();
    expect(lines).toContain("lyrics_unclean");
    expect(lines).not.toMatch(/shit/i);
  });

  it("notes full of swearing: the stored lyrics pass the clean check", async () => {
    const logs = quietLogs();
    const res = await post({ notes: SWEARING_NOTES, genre: "country" });
    expect(res.status).toBe(201);
    const parts = lyricsFromText(await storedLyrics((await res.json()).code));
    expect(parts.length).toBeGreaterThan(0);
    expect(isClean(parts)).toBe(true);
    expect(logs()).not.toMatch(/fuck|shit/i);
  });

  it("lyrics containing <script> text are stored as plain text, as given", async () => {
    quietLogs();
    const res = await post({ notes: withMarker("[fake-lyrics:script]"), genre: "rock" });
    expect(res.status).toBe(201);
    const { code } = await res.json();
    const song = await getSong(code, null);
    expect(song.lyrics?.flatMap((p) => p.lines).join("\n")).toContain("<script>");
  });
});
