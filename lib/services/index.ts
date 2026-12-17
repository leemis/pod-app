import "server-only";
import { getConfig } from "@/lib/config";
import { blobAudioStore, localAudioStore, type AudioStore } from "./audio-store";
import { elevenMusic, fakeMusic, type Music } from "./music";
import { claudeTextModel, fakeTextModel, type TextModel } from "./text-model";

// Picks the real or fake outside services from config. OUTSIDE_SERVICES=fake is refused in
// production by lib/config.ts. The audio store is Blob when a store is connected, else local.

export type ServiceKinds = {
  textModel: "claude" | "fake";
  music: "eleven-music" | "fake";
  /** Vercel Blob when a store is connected; otherwise files in .tmp/audio/. */
  audioStore: "blob" | "local";
};

export function serviceKinds(): ServiceKinds {
  const config = getConfig();
  const fake = config.outsideServices === "fake";
  return {
    textModel: fake ? "fake" : "claude",
    music: fake ? "fake" : "eleven-music",
    audioStore: config.blobStoreId ? "blob" : "local",
  };
}

export function getTextModel(): TextModel {
  const config = getConfig();
  if (config.outsideServices === "fake") return fakeTextModel;
  // lib/config.ts refuses to load without the key unless the services are fake.
  return claudeTextModel(config.anthropicApiKey as string);
}

export function getMusic(): Music {
  const config = getConfig();
  if (config.outsideServices === "fake") return fakeMusic;
  // lib/config.ts refuses to load without the key unless the services are fake.
  return elevenMusic(config.elevenlabsApiKey as string);
}

export function getAudioStore(): AudioStore {
  const { blobStoreId } = getConfig();
  return blobStoreId ? blobAudioStore(blobStoreId) : localAudioStore();
}

/** A locally stored MP3; null when the audio store is Blob or there is no such file. */
export async function readLocalAudio(name: string): Promise<Uint8Array | null> {
  if (getConfig().blobStoreId) return null;
  return localAudioStore().read(name);
}
