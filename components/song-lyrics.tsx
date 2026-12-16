import { Fragment } from "react";
import type { LyricPart } from "@/lib/shared/lyrics";

// The lyrics under their part labels (REQ-5 AC3, docs/mockup.html#teammate-song), shown as text,
// never as HTML (rule 35).
export function SongLyrics({ parts }: { parts: LyricPart[] }) {
  return (
    <div className="card lyrics">
      <h3>Lyrics</h3>
      {parts.map((part, i) => (
        <div className="lyric-part" key={i}>
          <span className="t-label">{part.label}</span>
          <p>
            {part.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {line}
              </Fragment>
            ))}
          </p>
        </div>
      ))}
    </div>
  );
}
