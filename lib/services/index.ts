import "server-only";
import { getConfig } from "@/lib/config";
import { claudeTextModel, fakeTextModel, type TextModel } from "./text-model";

// Picks the real or fake outside services from config. OUTSIDE_SERVICES=fake is refused in
// production by lib/config.ts. Music and the audio store arrive with STR-4 and are chosen here too.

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
