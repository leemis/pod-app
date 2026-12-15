import "server-only";
import { getConfig } from "@/lib/config";

// Picks the real or fake outside services from config. OUTSIDE_SERVICES=fake is refused in
// production by lib/config.ts. Each service's code (text-model.ts, music.ts, audio-store.ts)
// arrives with the first story that uses it, and is chosen here by these kinds.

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
