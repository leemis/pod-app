"use client";

// Copy link (REQ-9, docs/mockup.html#maker-song and #maker-copy-blocked). Copies the address this
// song page is served at and shows the "Link copied" toast. If the browser blocks copying, or has
// no Clipboard API, the link is shown selected in a read-only field instead.
import { useEffect, useRef, useState } from "react";
import { MESSAGES } from "@/lib/shared/messages";
import { Icon } from "./icon";
import { TOAST_MS, Toast } from "./toast";

type Props = { code: string };

export function CopyLink({ code }: Props) {
  const fieldRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const [link, setLink] = useState("");
  // Counts blocked presses, so each one selects the field again.
  const [blocked, setBlocked] = useState(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (blocked === 0) return;
    fieldRef.current?.focus();
    fieldRef.current?.select();
  }, [blocked]);

  function showToast(message: string) {
    clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(null), TOAST_MS);
  }

  function copy() {
    const href = new URL(`/s/${code}`, window.location.origin).href;
    setLink(href);
    // A missing Clipboard API throws inside the promise, so it takes the same path as a refusal.
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(href))
      .then(
        () => {
          setBlocked(0);
          showToast(MESSAGES.linkCopied);
        },
        () => {
          clearTimeout(timer.current);
          setToast(null);
          setBlocked((n) => n + 1);
        },
      );
  }

  return (
    <>
      <button className="btn btn-secondary" type="button" onClick={copy}>
        <Icon name="link" small />
        Copy link
      </button>
      {blocked > 0 && (
        <div className="field link-share">
          <label className="field-label" htmlFor="song-link">
            {MESSAGES.copyBlocked}
          </label>
          <input
            ref={fieldRef}
            className="input link-field"
            id="song-link"
            value={link}
            readOnly
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>
      )}
      <Toast message={toast} />
    </>
  );
}
