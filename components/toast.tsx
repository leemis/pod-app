"use client";

// A toast (docs/mockup.html#maker-song): one at a time, announced politely, gone after a few
// seconds. The live region is always on the page so screen readers hear each new message.
import { Icon } from "./icon";

export const TOAST_MS = 4000;

type Props = { message: string | null };

export function Toast({ message }: Props) {
  return (
    <div className="toast-wrap" role="status">
      {message && (
        <div className="toast">
          <Icon name="check" small />
          <span className="toast-text">{message}</span>
        </div>
      )}
    </div>
  );
}
