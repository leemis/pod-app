import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { put } from "@vercel/blob";

// Where a song's MP3 is kept: Vercel Blob when a store is connected, otherwise .tmp/audio/ for
// development and tests (docs/spec.md, Configuration). It gets a file name and the MP3, nothing
// else: never the notes (rule 16). The local store is the only code that writes to disk (rule 19).

/** Blob deletes the file by itself 91 days after upload (rule 20, REQ-13 AC3). */
export const AUDIO_TTL_DAYS = 91;

export type AudioStore = {
  /** Stores the MP3 and returns the address the player loads it from. */
  put(name: string, audio: Uint8Array): Promise<string>;
};

export type LocalAudioStore = AudioStore & {
  /** The stored MP3, or null when there is none of that name. */
  read(name: string): Promise<Uint8Array | null>;
};

const AUDIO_NAME = /^[A-Za-z0-9-]{1,64}\.mp3$/;

/** A plain file name ending in .mp3: no folders, so a request can never leave the audio folder. */
export function isAudioName(name: string): boolean {
  return AUDIO_NAME.test(name);
}

export function blobAudioStore(storeId: string, putBlob: typeof put = put): AudioStore {
  return {
    async put(name, audio) {
      const result = await putBlob(`audio/${name}`, Buffer.from(audio), {
        access: "public",
        contentType: "audio/mpeg",
        ttlDays: AUDIO_TTL_DAYS,
        storeId,
        addRandomSuffix: true,
      });
      return result.url;
    },
  };
}

export const LOCAL_AUDIO_DIR = join(process.cwd(), ".tmp", "audio");

/** The address app/api/dev/audio/[name]/route.ts serves a local file from. */
export const LOCAL_AUDIO_PATH = "/api/dev/audio/";

export function localAudioStore(dir: string = LOCAL_AUDIO_DIR): LocalAudioStore {
  return {
    async put(name, audio) {
      if (!isAudioName(name)) throw new Error("bad audio file name");
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, name), audio);
      return `${LOCAL_AUDIO_PATH}${name}`;
    },
    async read(name) {
      if (!isAudioName(name)) return null;
      try {
        return new Uint8Array(await readFile(join(dir, name)));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },
  };
}
