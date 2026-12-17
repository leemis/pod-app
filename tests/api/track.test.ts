import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { closePool, getPool } from "@/lib/db/client";
import { lyricsFromText } from "@/lib/shared/lyrics";
import type { MusicRequest } from "@/lib/services/music";
import { getSong } from "@/lib/songs/get-song";

// STR-4: recording the track and storing it (REQ-6, REQ-13), through POST /api/songs against the
// test database, the fake music service and the local audio store (.tmp/audio/). The services are
// wrapped so the test sees each request and upload; the wrappers call the real fakes.

const spy = vi.hoisted(() => ({
  requests: [] as unknown[],
  puts: [] as { name: string; audio: Uint8Array }[],
  failUpload: false,
}));

vi.mock("@/lib/services", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/services")>();
  return {
    ...real,
    getMusic: () => {
      const music = real.getMusic();
      return {
        compose: async (request: MusicRequest) => {
          spy.requests.push(structuredClone(request));
          return music.compose(request);
        },
      };
    },
    getAudioStore: () => {
      const store = real.getAudioStore();
      return {
        ...store,
        put: async (name: string, audio: Uint8Array) => {
          spy.puts.push({ name, audio });
          if (spy.failUpload) throw new Error("upload refused");
          return store.put(name, audio);
        },
      };
    },
  };
});

const SITE = "http://localhost:3000";
const AUDIO_DIR = join(process.cwd(), ".tmp", "audio");
const FIXTURE = join(process.cwd(), "tests", "fixtures", "song.mp3");

const SENTENCES = [
  "Q1 launch sync, Dec 14.",
  "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
  "Priya owns the onboarding checklist and the first draft is due Friday.",
  "Support gets a shared inbox before launch day.",
  "Dark mode is cut from this release.",
  "Next sync is Tuesday at 10 AM.",
];
const NOTES = SENTENCES.join(" ");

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

function getAudio(name: string, headers: Record<string, string> = {}): Promise<Response> {
  return import("@/app/api/dev/audio/[name]/route").then(({ GET }) =>
    GET(new Request(`${SITE}/api/dev/audio/${name}`, { headers }), { params: Promise.resolve({ name }) }),
  );
}

async function rowCount(): Promise<number> {
  const { rows } = await getPool().query("select count(*)::int as n from songs");
  return rows[0].n;
}

async function storedRow(code: string): Promise<{ lyrics: string; audio_url: string }> {
  const { rows } = await getPool().query("select lyrics, audio_url from songs where code = $1", [code]);
  return rows[0];
}

async function audioFiles(): Promise<string[]> {
  return readdir(AUDIO_DIR).catch(() => []);
}

function quietLogs() {
  const out = vi.spyOn(console, "log").mockImplementation(() => {});
  const err = vi.spyOn(console, "error").mockImplementation(() => {});
  return () => [...out.mock.calls, ...err.mock.calls].map((c) => c.map(String).join(" ")).join("\n");
}

describe("the track (STR-4)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    spy.requests.length = 0;
    spy.puts.length = 0;
    spy.failUpload = false;
  });
  afterAll(() => closePool());

  it("a Pop song: the track is stored and the song page gets its audio address", async () => {
    quietLogs();
    const res = await post({ notes: NOTES, genre: "pop" });
    expect(res.status).toBe(201);
    const { code } = await res.json();

    const row = await storedRow(code);
    expect(row.audio_url).toMatch(/^\/api\/dev\/audio\/[A-Za-z0-9-]+\.mp3$/);
    const song = await getSong(code, null);
    expect(song.audioUrl).toBe(row.audio_url);

    // The stored file is the fixture MP3, served by the local audio route.
    const name = row.audio_url.split("/").pop()!;
    const served = await getAudio(name);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("audio/mpeg");
    expect(Buffer.from(await served.arrayBuffer()).equals(await readFile(FIXTURE))).toBe(true);
  });

  it("the request to the music service carries the stored lyric lines and the genre; parts add up to 60 s", async () => {
    quietLogs();
    const res = await post({ notes: NOTES, genre: "pop" });
    expect(res.status).toBe(201);
    const { code } = await res.json();

    expect(spy.requests).toHaveLength(1);
    const request = spy.requests[0] as MusicRequest;
    expect(request.genre).toBe("pop");
    const stored = lyricsFromText((await storedRow(code)).lyrics);
    expect(request.sections.map((s) => ({ label: s.label, lines: s.lines }))).toEqual(stored);
    expect(request.sections.reduce((sum, s) => sum + s.durationMs, 0)).toBe(60_000);
  });

  it("the music service fails: an error code, no song row and no stored audio file", async () => {
    const logs = quietLogs();
    const before = await rowCount();
    const filesBefore = await audioFiles();
    const res = await post({ notes: `[fake-music:fail] ${NOTES}`, genre: "rock" });
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: { code: "music_failed" } });
    expect(await rowCount()).toBe(before);
    expect(spy.puts).toHaveLength(0);
    expect(await audioFiles()).toEqual(filesBefore);
    expect(logs()).toContain("music_failed");
  });

  it("the upload fails after the track is made: an error code and no song row", async () => {
    quietLogs();
    spy.failUpload = true;
    const before = await rowCount();
    const res = await post({ notes: NOTES, genre: "metal" });
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ error: { code: "audio_upload_failed" } });
    expect(text).not.toContain("upload refused");
    expect(spy.requests).toHaveLength(1);
    expect(spy.puts).toHaveLength(1);
    expect(await rowCount()).toBe(before);
  });

  it("the upload gets only a file name and the MP3: the notes never reach the audio store", async () => {
    const logs = quietLogs();
    const res = await post({ notes: NOTES, genre: "christmas" });
    expect(res.status).toBe(201);
    expect(spy.puts).toHaveLength(1);
    const { name, audio } = spy.puts[0];
    expect(name).toMatch(/^[A-Za-z0-9-]+\.mp3$/);
    expect(Buffer.from(audio).equals(await readFile(FIXTURE))).toBe(true);
    const asText = `${name}\n${Buffer.from(audio).toString("latin1")}`;
    for (const sentence of SENTENCES) expect(asText).not.toContain(sentence);
    expect(logs()).not.toContain(SENTENCES[1]);
  });

  it("local audio route: byte ranges for seeking, 404 for a missing or unsafe name", async () => {
    quietLogs();
    const res = await post({ notes: NOTES, genre: "country" });
    const { code } = await res.json();
    const name = (await storedRow(code)).audio_url.split("/").pop()!;
    const fixture = await readFile(FIXTURE);

    const part = await getAudio(name, { range: "bytes=100-199" });
    expect(part.status).toBe(206);
    expect(part.headers.get("content-range")).toBe(`bytes 100-199/${fixture.length}`);
    expect(Buffer.from(await part.arrayBuffer()).equals(fixture.subarray(100, 200))).toBe(true);

    const open = await getAudio(name, { range: "bytes=1000-" });
    expect(open.status).toBe(206);
    expect((await open.arrayBuffer()).byteLength).toBe(fixture.length - 1000);

    expect((await getAudio("nosuchfile.mp3")).status).toBe(404);
    expect((await getAudio("..%2F..%2Fpackage.json")).status).toBe(404);
    expect((await getAudio("package.json")).status).toBe(404);
  });
});
