"use client";

// The "Drop a document" area (REQ-2): drop a file on it or press Choose file. The file is read here,
// in the browser, and only its text is handed to the form (REQ-13 AC1). docs/mockup.html
// #maker-make-reading, #maker-make-file and #maker-file-error.
import { useEffect, useRef, useState, type DragEvent } from "react";

import { documentMessage, DOCUMENT_ACCEPT, formatFileSize, readDocument } from "@/lib/documents/read-document";
import { log } from "@/lib/log";
import { Icon } from "./icon";
import { ProgressBar } from "./progress-bar";

export type AddedDocument = { name: string; size: number };

export function DropArea({
  added,
  onAdded,
  onRemove,
  onReadingChange,
}: {
  /** The document whose text is in the notes box, if any. Kept by the form, so it outlives a failed make. */
  added: AddedDocument | null;
  onAdded: (text: string, document: AddedDocument) => void;
  onRemove: () => void;
  onReadingChange: (reading: boolean) => void;
}) {
  const [reading, setReading] = useState<{ name: string; progress: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chooseRef = useRef<HTMLButtonElement>(null);
  const focusChoose = useRef(false);
  // Each read gets a number; a read that a newer one has replaced, or that ends after the area has
  // gone, changes nothing.
  const latest = useRef(0);

  useEffect(
    () => () => {
      latest.current += 1;
    },
    [],
  );

  // After Remove, focus goes to Choose file, which takes Remove's place.
  useEffect(() => {
    if (added || !focusChoose.current) return;
    focusChoose.current = false;
    chooseRef.current?.focus();
  }, [added]);

  async function read(file: File) {
    const mine = ++latest.current;
    setError(null);
    setReading({ name: file.name, progress: 0 });
    onReadingChange(true);
    let outcome: Awaited<ReturnType<typeof readDocument>>;
    try {
      outcome = await readDocument(file, (progress) => {
        if (latest.current === mine) setReading({ name: file.name, progress });
      });
    } catch {
      // The browser could not read the file at all (it was moved, or access was lost). The log names
      // no file (rule 9).
      log.error("document_read_failed", { code: "file_no_text" });
      outcome = { problem: { code: "file_no_text" } };
    }
    if (latest.current !== mine) return;
    setReading(null);
    onReadingChange(false);
    // A file that can't be read leaves the notes box, and any earlier file, as they were (REQ-2 AC4–AC6).
    if ("problem" in outcome) setError(documentMessage(outcome.problem));
    else onAdded(outcome.text, { name: file.name, size: file.size });
  }

  function allowDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) void read(file);
  }

  return (
    <div className="stack">
      <div
        className={added || reading ? "drop has-file" : "drop"}
        onDragEnter={allowDrop}
        onDragOver={allowDrop}
        onDrop={drop}
      >
        <span className="empty-icon">
          <Icon name={added || reading ? "doc" : "upload"} />
        </span>
        <div className="drop-body" aria-live="polite">
          {reading ? (
            <>
              <div className="drop-title">Reading {reading.name}…</div>
              <ProgressBar value={reading.progress * 100} />
            </>
          ) : added ? (
            <>
              <div className="drop-title">{added.name}</div>
              <div className="t-small t-muted">Text added below · {formatFileSize(added.size)}</div>
            </>
          ) : (
            <>
              <div className="drop-title">Drop a document</div>
              <div className="t-small t-muted">.txt, .md, .docx or .pdf, up to 10 MB</div>
            </>
          )}
        </div>
        {reading ? null : added ? (
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => {
              focusChoose.current = true;
              setError(null);
              onRemove();
            }}
          >
            <Icon name="x" small />
            Remove
          </button>
        ) : (
          <button ref={chooseRef} className="btn btn-secondary" type="button" onClick={() => inputRef.current?.click()}>
            Choose file
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={DOCUMENT_ACCEPT}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Emptied so that choosing the same file again reads it again.
            event.target.value = "";
            if (file) void read(file);
          }}
        />
      </div>
      {error ? (
        <div className="field-error" role="alert">
          <Icon name="alert" small />
          {error}
        </div>
      ) : null}
    </div>
  );
}
