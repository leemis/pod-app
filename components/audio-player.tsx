"use client";

// The song's audio player (REQ-8 AC4, docs/mockup.html#teammate-song): play/pause, a seek bar
// and the elapsed and total time as m:ss. If the audio does not load it shows the REQ-11 AC5
// message with Try again (#teammate-audio-failed). Every control works by keyboard, pointer and
// touch, with 44 px targets (REQ-12 AC2).
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { formatClock } from "@/lib/shared/format-time";
import { genreName, type NamedGenreId } from "@/lib/shared/genres";
import { MESSAGES } from "@/lib/shared/messages";
import { GENRE_ICONS } from "./genre-tiles";
import { Icon } from "./icon";
import { ProgressBar } from "./progress-bar";

/** children: the song's actions, shown at the foot of the player card as in the mockup. */
type Props = { src: string; genre: NamedGenreId; takeawayCount: number; children?: ReactNode };

type Status = "loading" | "ready" | "failed";

/** Seconds moved by an arrow key, and by Page Up / Page Down. */
const STEP = 5;
const BIG_STEP = 10;

export function AudioPlayer({ src, genre, takeawayCount, children }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const retried = useRef(false);
  const [status, setStatus] = useState<Status>(src ? "loading" : "failed");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const total = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const name = genreName(genre);

  // The audio may finish loading, or fail, before React attaches its handlers.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    if (audio.error) setStatus("failed");
    else if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) {
      setDuration(audio.duration);
      setStatus("ready");
    }
  }, [src]);

  // After Try again, keyboard focus moves to the play button once it is back.
  useEffect(() => {
    if (status === "ready" && retried.current) {
      retried.current = false;
      playRef.current?.focus();
    }
  }, [status]);

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }

  function seekTo(seconds: number) {
    const audio = audioRef.current;
    if (!audio || total === 0) return;
    const to = Math.min(total, Math.max(0, seconds));
    audio.currentTime = to;
    setTime(to);
  }

  function onSeekKey(event: KeyboardEvent<HTMLDivElement>) {
    const now = audioRef.current?.currentTime ?? time;
    const moves: Record<string, number> = {
      ArrowRight: now + STEP,
      ArrowUp: now + STEP,
      ArrowLeft: now - STEP,
      ArrowDown: now - STEP,
      PageUp: now + BIG_STEP,
      PageDown: now - BIG_STEP,
      Home: 0,
      End: total,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    seekTo(moves[event.key]);
  }

  function seekToPointer(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    seekTo(((event.clientX - rect.left) / rect.width) * total);
  }

  function retry() {
    const audio = audioRef.current;
    if (!audio || !src) return;
    retried.current = true;
    setStatus("loading");
    audio.load();
  }

  return (
    <div className="card player">
      <audio
        ref={audioRef}
        src={src || undefined}
        preload="metadata"
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration);
          setStatus("ready");
        }}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setStatus("failed");
        }}
      />
      <div className="player-top">
        <div className="art" role="img" aria-label={`${name} song art`}>
          <Icon name={GENRE_ICONS[genre]} />
        </div>
        <div>
          <div className="t-heading">{name}</div>
          <div className="t-small t-muted">
            {takeawayCount} takeaways{status === "ready" && total > 0 ? ` · ${formatClock(total)}` : ""}
          </div>
        </div>
      </div>
      {status === "failed" ? (
        <div className="alert" role="alert">
          <Icon name="alert" />
          <span className="alert-text">{MESSAGES.audioFailed}</span>
          <button className="btn btn-secondary" type="button" onClick={retry}>
            {MESSAGES.tryAgain}
          </button>
        </div>
      ) : (
        <div className="player-controls">
          <button
            ref={playRef}
            className="btn btn-primary btn-icon btn-lg"
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            onClick={togglePlay}
          >
            <Icon name={playing ? "pause" : "play"} fill={!playing} />
          </button>
          <div className="player-seek">
            <div
              className="seek-hit"
              role="slider"
              aria-label="Seek"
              aria-valuemin={0}
              aria-valuemax={Math.round(total)}
              aria-valuenow={Math.round(Math.min(time, total))}
              aria-valuetext={`${formatClock(time)} of ${formatClock(total)}`}
              tabIndex={0}
              onKeyDown={onSeekKey}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                seekToPointer(e);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) seekToPointer(e);
              }}
            >
              <ProgressBar value={total > 0 ? (time / total) * 100 : 0} />
            </div>
            <div className="times">
              <span>{formatClock(time)}</span>
              <span>{formatClock(total)}</span>
            </div>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
