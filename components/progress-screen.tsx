"use client";

// The progress screen while a song is made: docs/mockup.html#maker-making (REQ-7 AC1, REQ-12).
// Finished stages show a check, the current one is highlighted, the rest wait. Focus moves to the
// heading when it opens, and a status region announces the current stage.
import { useEffect, useRef } from "react";

import { genreName, type GenreId } from "@/lib/shared/genres";
import { STAGES } from "@/lib/shared/stream-events";
import { GENRE_ICONS } from "./genre-tiles";
import { Icon } from "./icon";

/** current: the index of the stage under way; STAGES.length when all are done. */
export function ProgressScreen({ genre, current }: { genre: GenreId; current: number }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  const now = STAGES[current];
  return (
    <div className="card making">
      <span className="empty-icon">
        <Icon name={GENRE_ICONS[genre]} />
      </span>
      <h1 ref={headingRef} tabIndex={-1}>
        {genre === "surprise" ? "Making your song" : `Making your ${genreName(genre)} song`}
      </h1>
      <p className="t-muted">Stay on this page — your song opens here when it&apos;s ready.</p>
      <div className="segments" aria-hidden="true">
        {STAGES.map((stage, i) => (
          <span key={stage.id} className={i < current ? "is-done" : i === current ? "is-now" : undefined} />
        ))}
      </div>
      <ul className="list stages">
        {STAGES.map((stage, i) =>
          i < current ? (
            <li className="list-item" key={stage.id}>
              <Icon name="check" extra="stage-done" />
              <span className="sr-only">Done: </span>
              <span className="list-item-body">{stage.label}</span>
            </li>
          ) : i === current ? (
            <li className="list-item" key={stage.id}>
              <Icon name="note" extra="stage-now" />
              <span className="sr-only">In progress: </span>
              <span className="list-item-body list-item-title">{stage.label}…</span>
            </li>
          ) : (
            <li className="list-item stage-wait" key={stage.id}>
              <Icon name="circle" />
              <span className="sr-only">Waiting: </span>
              <span className="list-item-body">{stage.label}</span>
            </li>
          ),
        )}
      </ul>
      <p className="sr-only" role="status">
        {now ? `${now.label}…` : "Your song is ready."}
      </p>
    </div>
  );
}
