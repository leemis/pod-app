import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { closePool, getPool } from "@/lib/db/client";
import type { MusicRequest } from "@/lib/services/music";

// STR-5: POST /api/songs streams the stages of a make, one JSON line each, then a final line with
// the link code or an error code (REQ-7). The browser asks for the stream with
// Accept: application/x-ndjson. Runs against the test database and the fakes; the music service
// is wrapped so a test can hold it, like a maker closing the tab while the song records.

const hold = vi.hoisted(() => ({ musicMs: 0 }));

vi.mock("@/lib/services", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/services")>();
  return {
    ...real,
    getMusic: () => {
      const music = real.getMusic();
      return {
        compose: async (request: MusicRequest) => {
          if (hold.musicMs) await new Promise((resolve) => setTimeout(resolve, hold.musicMs));
          return music.compose(request);
        },
      };
    },
  };
});

const SITE = "http://localhost:3000";
const NOTES = [
  "Christmas party planning, Dec 1.",
  "The party moves to the 19th so the warehouse team can come.",
  "Sam books the room and the caterer by Friday.",
  "Everyone brings one wrapped gift under twenty dollars.",
  "The playlist is Jo's job this year.",
  "Next check-in is Monday at noon.",
].join(" ");

type Line = { stage?: string; code?: string; error?: { code: string } };

function request(body: unknown, init: { accept?: string; signal?: AbortSignal; cookie?: string } = {}): Request {
  const headers = new Headers({ "content-type": "application/json", host: "localhost:3000", origin: SITE });
  headers.set("accept", init.accept ?? "application/x-ndjson");
  if (init.cookie) headers.set("cookie", init.cookie);
  return new Request(`${SITE}/api/songs`, { method: "POST", headers, body: JSON.stringify(body), signal: init.signal });
}

async function post(body: unknown, init?: Parameters<typeof request>[1]): Promise<Response> {
  const { POST } = await import("@/app/api/songs/route");
  return POST(request(body, init));
}

async function lines(res: Response): Promise<Line[]> {
  const text = await res.text();
  expect(text.endsWith("\n")).toBe(true);
  return text
    .split("\n")
    .filter((l) => l !== "")
    .map((l) => JSON.parse(l));
}

async function rowCount(): Promise<number> {
  const { rows } = await getPool().query("select count(*)::int as n from songs");
  return rows[0].n;
}

function captureLogs() {
  const out = vi.spyOn(console, "log").mockImplementation(() => {});
  const err = vi.spyOn(console, "error").mockImplementation(() => {});
  return () => [...out.mock.calls, ...err.mock.calls].map((c) => c.map(String).join(" "));
}

const STAGES = [{ stage: "reading" }, { stage: "takeaways" }, { stage: "lyrics" }, { stage: "recording" }];

describe("POST /api/songs, streamed", () => {
  afterEach(() => {
    hold.musicMs = 0;
    vi.restoreAllMocks();
  });
  afterAll(() => closePool());

  it("still runs for up to 300 seconds (rule 23)", async () => {
    const route = await import("@/app/api/songs/route");
    expect(route.maxDuration).toBe(300);
  });

  it("sends one JSON line per stage, in order, then a final line with the code of the saved song", async () => {
    captureLogs();
    const before = await rowCount();
    const res = await post({ notes: NOTES, genre: "christmas" });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^application\/x-ndjson/);
    expect(res.headers.get("set-cookie")).toMatch(/visitor=[0-9a-f]{32}/);

    const got = await lines(res);
    expect(got.slice(0, 4)).toEqual(STAGES);
    expect(got).toHaveLength(5);
    expect(Object.keys(got[4])).toEqual(["code"]);
    expect(got[4].code).toMatch(/^[A-Za-z0-9]{10}$/);

    expect(await rowCount()).toBe(before + 1);
    const { rows } = await getPool().query("select genre from songs where code = $1", [got[4].code]);
    expect(rows[0].genre).toBe("christmas");
  });

  it("a failing music service: the stages so far, then an error line with its code, and no song", async () => {
    captureLogs();
    const before = await rowCount();
    const res = await post({ notes: `[fake-music:fail] ${NOTES}`, genre: "rock" });
    expect(res.status).toBe(200);
    const got = await lines(res);
    expect(got).toEqual([...STAGES, { error: { code: "music_failed" } }]);
    expect(await rowCount()).toBe(before);
  });

  it("too few takeaways: an error line with no_takeaways after the takeaways stage, and no song", async () => {
    captureLogs();
    const before = await rowCount();
    const notes = `[fake-takeaways:2] ${"Filler words that only pad the notes out to length. ".repeat(5)}`;
    const got = await lines(await post({ notes, genre: "pop" }));
    expect(got).toEqual([STAGES[0], STAGES[1], { error: { code: "no_takeaways" } }]);
    expect(await rowCount()).toBe(before);
  });

  it("notes that fail the server's check end the stream with their code", async () => {
    captureLogs();
    const got = await lines(await post({ notes: "n".repeat(199), genre: "country" }));
    expect(got.at(-1)).toEqual({ error: { code: "notes_too_short" } });
    expect(got.some((l) => "code" in l)).toBe(false);
  });

  it("a request from another site is refused before any stream starts", async () => {
    const { POST } = await import("@/app/api/songs/route");
    const req = request({ notes: NOTES, genre: "pop" });
    const headers = new Headers(req.headers);
    headers.set("origin", "https://evil.example");
    const res = await POST(new Request(req, { headers }));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: { code: "forbidden_origin" } });
  });

  it("the maker closes the tab mid-make (the stream is cancelled): no song row is saved", async () => {
    const logs = captureLogs();
    hold.musicMs = 300;
    const before = await rowCount();
    const res = await post({ notes: NOTES, genre: "country" });
    const reader = res.body!.getReader();
    const first = new TextDecoder().decode((await reader.read()).value);
    expect(first.split("\n")[0]).toBe('{"stage":"reading"}');
    await reader.cancel();

    await vi.waitFor(() => expect(logs().some((l) => l.includes('"event":"song_abandoned"'))).toBe(true), {
      timeout: 5_000,
    });
    expect(await rowCount()).toBe(before);
    expect(logs().some((l) => l.includes('"event":"song_ready"'))).toBe(false);
  });

  it("the maker closes the tab mid-make (the request is aborted): no song row is saved", async () => {
    const logs = captureLogs();
    hold.musicMs = 300;
    const before = await rowCount();
    const controller = new AbortController();
    const res = await post({ notes: NOTES, genre: "metal" }, { signal: controller.signal });
    expect(res.status).toBe(200);
    controller.abort();

    await vi.waitFor(() => expect(logs().some((l) => l.includes('"event":"song_abandoned"'))).toBe(true), {
      timeout: 5_000,
    });
    expect(await rowCount()).toBe(before);
    expect(logs().some((l) => l.includes('"event":"song_ready"'))).toBe(false);
  });

  it("an aborted request without the stream saves no song either", async () => {
    const logs = captureLogs();
    hold.musicMs = 300;
    const before = await rowCount();
    const controller = new AbortController();
    const pending = post({ notes: NOTES, genre: "pop" }, { signal: controller.signal, accept: "application/json" });
    setTimeout(() => controller.abort(), 50);
    await pending;
    expect(await rowCount()).toBe(before);
    expect(logs().some((l) => l.includes('"event":"song_abandoned"'))).toBe(true);
  });

  it("logs song_ready with the code and milliseconds, and no notes, takeaways, lyrics or visitor id", async () => {
    const logs = captureLogs();
    const id = "0123456789abcdef0123456789abcdef";
    const got = await lines(await post({ notes: NOTES, genre: "christmas" }, { cookie: `visitor=${id}` }));
    const code = got.at(-1)!.code!;

    const ready = logs().filter((l) => l.includes('"event":"song_ready"'));
    expect(ready).toHaveLength(1);
    const line = JSON.parse(ready[0]);
    expect(Object.keys(line).sort()).toEqual(["event", "level", "ms", "song", "time"]);
    expect(line.song).toBe(code);
    expect(Number.isInteger(line.ms)).toBe(true);
    expect(line.ms).toBeGreaterThanOrEqual(0);

    const { rows } = await getPool().query("select takeaways, lyrics from songs where code = $1", [code]);
    const all = logs().join("\n");
    expect(all).not.toContain(id);
    expect(all).not.toContain("warehouse team");
    for (const takeaway of rows[0].takeaways as string[]) expect(all).not.toContain(takeaway);
    for (const lyric of (rows[0].lyrics as string).split("\n").filter((l) => l.length > 8 && !/^\[/.test(l))) {
      expect(all).not.toContain(lyric);
    }
  });
});
