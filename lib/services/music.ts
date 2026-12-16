import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import type { NamedGenreId } from "@/lib/shared/genres";

// The music service: Eleven Music in production, a fake in tests and previews (rule 4, rule 37).
// It takes the lyric parts with their lengths and the genre, and returns the MP3.

export const MUSIC_MODEL = "music_v2_5";

export type MusicSection = { label: string; lines: string[]; durationMs: number };

export type MusicRequest = { genre: NamedGenreId; sections: MusicSection[] };

export type Music = {
  compose(request: MusicRequest): Promise<Uint8Array>;
};

// How each genre sounds (REQ-6 AC2). The first chunk's styles set the song's direction.
const GENRE_STYLES: Record<NamedGenreId, string[]> = {
  country: ["country", "acoustic guitar", "fiddle", "warm male vocals", "storytelling", "upbeat", "singalong chorus"],
  pop: ["pop", "catchy hook", "bright synths", "punchy drums", "clear female vocals", "upbeat", "radio-ready"],
  metal: ["heavy metal", "distorted guitars", "double kick drums", "powerful vocals", "epic", "intense", "fast"],
  rock: ["rock", "electric guitars", "driving drums", "anthemic", "confident vocals", "big chorus", "energetic"],
  christmas: ["christmas", "sleigh bells", "festive", "warm vocals", "jolly", "orchestral pop", "singalong chorus"],
};
const SHARED_STYLES = ["sung vocals", "clear lyrics", "great production quality"];

async function collect(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  return new Uint8Array(Buffer.concat(chunks));
}

export function elevenMusic(apiKey: string): Music {
  const client = new ElevenLabsClient({ apiKey, maxRetries: 2 });
  return {
    async compose({ genre, sections }) {
      const stream = await client.music.compose({
        modelId: MUSIC_MODEL,
        compositionPlan: {
          chunks: sections.map((section, i) => ({
            text: [`[${section.label}]`, ...section.lines].join("\n"),
            durationMs: section.durationMs,
            positiveStyles: i === 0 ? [...GENRE_STYLES[genre], ...SHARED_STYLES] : GENRE_STYLES[genre].slice(0, 3),
          })),
        },
      });
      return collect(stream);
    },
  };
}

// The fake returns tests/fixtures/song.mp3, a silent 62-second MP3. A lyric line holding
// [fake-music:fail] makes it fail, so tests can check what happens then. The marker travels from
// the notes: without a takeaways marker the fake lyrics sing the notes' first sentences.
const FAIL_MARKER = "[fake-music:fail]";

export const FAKE_TRACK_PATH = join(process.cwd(), "tests", "fixtures", "song.mp3");

export const fakeMusic: Music = {
  async compose({ sections }) {
    if (sections.some((s) => s.lines.some((line) => line.includes(FAIL_MARKER)))) {
      throw new Error("fake music service failure");
    }
    return new Uint8Array(await readFile(FAKE_TRACK_PATH));
  },
};
