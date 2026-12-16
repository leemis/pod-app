"use client";

// The time a song was made, in the viewer's own time zone (REQ-8 AC3). The server does not know
// that zone, so the text is filled in by the browser; the server sends only the machine-readable time.
import { useSyncExternalStore } from "react";
import { formatMadeAt } from "@/lib/shared/format-time";

const noChanges = () => () => {};

export function SongMadeAt({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    noChanges,
    () => formatMadeAt(new Date(iso)),
    () => "",
  );
  return (
    <time className="t-small t-muted" dateTime={iso}>
      {text}
    </time>
  );
}
