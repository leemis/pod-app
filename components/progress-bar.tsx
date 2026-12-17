// The Clarity progress bar (docs/design/components.css). The one file allowed a style prop, and it
// sets only --value (rules/nextjs.md rule 33). Used by the player's seek bar and the drop area's
// reading bar.
import type { CSSProperties } from "react";

/** value: 0 to 100. */
export function ProgressBar({ value }: { value: number }) {
  const percent = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <div className="progress progress-primary" style={{ "--value": `${percent}%` } as CSSProperties}>
      <span />
    </div>
  );
}
