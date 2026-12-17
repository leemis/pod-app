import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AudioPlayer } from "@/components/audio-player";
import { CopyLink } from "@/components/copy-link";
import { SongMadeAt } from "@/components/song-made-at";
import { SongLyrics } from "@/components/song-lyrics";
import { SongTakeaways } from "@/components/song-takeaways";
import { SongError } from "@/lib/shared/errors";
import { genreLabel, genreName } from "@/lib/shared/genres";
import { getSong, type SongView } from "@/lib/songs/get-song";
import { VISITOR_COOKIE, readVisitorId } from "@/lib/songs/visitor";

// The song page (docs/mockup.html#teammate-song). Built on each request, never cached, and
// kept out of search engines (REQ-8 AC2, REQ-14 AC5). The player shows the song's MP3 (REQ-8 AC4).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ code: string }> };

async function loadSong(params: Props["params"]): Promise<SongView> {
  const { code } = await params;
  const visitorId = readVisitorId((await cookies()).get(VISITOR_COOKIE)?.value);
  try {
    return await getSong(code, visitorId);
  } catch (error) {
    if (error instanceof SongError && error.code === "not_found") notFound();
    throw error;
  }
}

async function Song({ params }: Props) {
  const song = await loadSong(params);
  return (
    <>
      <div className="page-head">
        <div className="row">
          <span className="chip chip-accent">{genreLabel(song.genre, song.surprise)}</span>
          <SongMadeAt iso={song.madeAt} />
        </div>
        <h1>A {genreName(song.genre)} song from the notes</h1>
      </div>
      <div className="song-grid">
        <div className="stack">
          <AudioPlayer src={song.audioUrl ?? ""} genre={song.genre} takeawayCount={song.takeaways.length}>
            <div className="actions">
              <CopyLink code={song.code} />
            </div>
          </AudioPlayer>
          <SongTakeaways takeaways={song.takeaways} />
        </div>
        {song.lyrics && <SongLyrics parts={song.lyrics} />}
      </div>
    </>
  );
}

export default function SongPage({ params }: Props) {
  return (
    <main className="page page-wide">
      <Suspense fallback={null}>
        <Song params={params} />
      </Suspense>
    </main>
  );
}
