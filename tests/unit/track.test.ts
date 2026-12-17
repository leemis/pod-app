import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { formatClock } from "@/lib/shared/format-time";
import { AUDIO_TTL_DAYS, blobAudioStore, isAudioName, localAudioStore } from "@/lib/services/audio-store";
import { MUSIC_MODEL, fakeMusic } from "@/lib/services/music";
import { TRACK_MS, musicRequest } from "@/lib/songs/make-song";

// STR-4: the request to the music service, the audio store and the player's m:ss time
// (REQ-6, REQ-8 AC4, REQ-13 AC3).

const FIXTURE = join(process.cwd(), "tests", "fixtures", "song.mp3");

describe("musicRequest", () => {
  it("asks for music_v2_5", () => {
    expect(MUSIC_MODEL).toBe("music_v2_5");
  });

  it("carries every lyric line and the genre, with part lengths adding up to 60 seconds", () => {
    const parts = [
      { label: "Verse", lines: ["one", "two", "three", "four", "five"] },
      { label: "Chorus", lines: ["six", "seven", "eight"] },
      { label: "Outro", lines: ["nine"] },
    ];
    const request = musicRequest(parts, "pop");
    expect(TRACK_MS).toBe(60_000);
    expect(request.genre).toBe("pop");
    expect(request.sections.map((s) => s.label)).toEqual(["Verse", "Chorus", "Outro"]);
    expect(request.sections.map((s) => s.lines)).toEqual(parts.map((p) => p.lines));
    expect(request.sections.reduce((sum, s) => sum + s.durationMs, 0)).toBe(60_000);
    for (const s of request.sections) expect(Number.isInteger(s.durationMs)).toBe(true);
    // Longer parts get more time.
    expect(request.sections[0].durationMs).toBeGreaterThan(request.sections[2].durationMs);
  });

  it("16 one-line parts: still 60 seconds, every part at least the service's 3-second minimum", () => {
    const parts = Array.from({ length: 16 }, (_, i) => ({ label: `Part ${i + 1}`, lines: [`line ${i + 1}`] }));
    const request = musicRequest(parts, "metal");
    expect(request.sections.reduce((sum, s) => sum + s.durationMs, 0)).toBe(60_000);
    for (const s of request.sections) expect(s.durationMs).toBeGreaterThanOrEqual(3_000);
  });

  it("lengths that do not divide evenly still add up to exactly 60 seconds", () => {
    const parts = [
      { label: "Verse", lines: ["a", "b", "c", "d", "e", "f", "g"] },
      { label: "Chorus", lines: ["h", "i", "j", "k", "l", "m"] },
    ];
    const request = musicRequest(parts, "country");
    expect(request.sections.reduce((sum, s) => sum + s.durationMs, 0)).toBe(60_000);
  });
});

describe("fake music service", () => {
  it("returns the fixture MP3", async () => {
    const audio = await fakeMusic.compose(musicRequest([{ label: "Verse", lines: ["la la la"] }], "rock"));
    expect(Buffer.from(audio).equals(await readFile(FIXTURE))).toBe(true);
  });

  it("fails when a line holds [fake-music:fail]", async () => {
    const request = musicRequest([{ label: "Verse", lines: ["[fake-music:fail] la la"] }], "rock");
    await expect(fakeMusic.compose(request)).rejects.toThrow();
  });
});

describe("audio store", () => {
  const dirs: string[] = [];
  afterEach(async () => {
    for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
  });

  it("Blob upload: public MP3 with ttlDays 91, returning the file's address", async () => {
    const calls: { pathname: string; body: unknown; options: Record<string, unknown> }[] = [];
    const store = blobAudioStore("store_123", async (pathname, body, options) => {
      calls.push({ pathname, body, options: options as unknown as Record<string, unknown> });
      return { url: `https://blob.example/${pathname}` } as Awaited<ReturnType<typeof import("@vercel/blob").put>>;
    });
    const audio = new Uint8Array([0xff, 0xf3, 0x18, 0xc0]);
    const url = await store.put("abc123.mp3", audio);

    expect(AUDIO_TTL_DAYS).toBe(91);
    expect(calls).toHaveLength(1);
    expect(calls[0].options).toMatchObject({
      access: "public",
      contentType: "audio/mpeg",
      ttlDays: 91,
      storeId: "store_123",
    });
    expect(calls[0].pathname).toContain("abc123.mp3");
    expect(Buffer.from(calls[0].body as Uint8Array).equals(Buffer.from(audio))).toBe(true);
    expect(url).toBe(`https://blob.example/${calls[0].pathname}`);
  });

  it("local store: writes the file in its folder and serves it from /api/dev/audio/", async () => {
    const dir = await mkdtemp(join(tmpdir(), "audio-"));
    dirs.push(dir);
    const store = localAudioStore(dir);
    const audio = new Uint8Array(await readFile(FIXTURE));
    const url = await store.put("abc123.mp3", audio);
    expect(url).toBe("/api/dev/audio/abc123.mp3");
    expect(await readdir(dir)).toEqual(["abc123.mp3"]);
    expect(Buffer.from((await store.read("abc123.mp3"))!).equals(Buffer.from(audio))).toBe(true);
    expect(await store.read("missing.mp3")).toBeNull();
  });

  it("only plain .mp3 names are audio names", () => {
    expect(isAudioName("abc123.mp3")).toBe(true);
    expect(isAudioName("sample0001.mp3")).toBe(true);
    for (const bad of ["../secret.mp3", "a/b.mp3", "abc.wav", ".mp3", "abc.mp3/", "a b.mp3", `${"a".repeat(80)}.mp3`]) {
      expect(isAudioName(bad)).toBe(false);
    }
  });
});

describe("formatClock (m:ss)", () => {
  for (const [seconds, text] of [
    [0, "0:00"],
    [5, "0:05"],
    [24.9, "0:24"],
    [62, "1:02"],
    [600, "10:00"],
    [Number.NaN, "0:00"],
    [Number.POSITIVE_INFINITY, "0:00"],
    [-3, "0:00"],
  ] as const) {
    it(`${seconds} s is ${text}`, () => {
      expect(formatClock(seconds)).toBe(text);
    });
  }
});
