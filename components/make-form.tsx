"use client";

// The make form: notes box, live counter and genre tiles. Pressing Make my song checks the form
// in the browser (REQ-1, REQ-3), then sends the notes and genre to POST /api/songs and opens the
// song page (STR-2). The staged progress screen arrives in STR-5, the server-error and offline
// messages in STR-6.
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";

import type { GenreId } from "@/lib/shared/genres";
import { ErrorReply, MadeReply } from "@/lib/shared/make-request";
import { MESSAGES, notesMessage } from "@/lib/shared/messages";
import { checkNotes, countChars, formatCounter } from "@/lib/shared/notes";
import { GenreTiles } from "./genre-tiles";
import { Icon } from "./icon";

type Outcome = { code: string } | { error: string | null };

async function send(notes: string, genre: GenreId): Promise<Outcome> {
  try {
    const res = await fetch("/api/songs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ notes, genre }),
    });
    const body: unknown = await res.json();
    const made = MadeReply.safeParse(body);
    if (res.ok && made.success) return { code: made.data.code };
    const failed = ErrorReply.safeParse(body);
    return { error: failed.success ? failed.data.error.code : null };
  } catch {
    return { error: null };
  }
}

export function MakeForm() {
  const id = useId();
  const notesId = `${id}-notes`;
  const notesErrorId = `${id}-notes-error`;
  const hintId = `${id}-notes-hint`;
  const router = useRouter();

  const [notes, setNotes] = useState("");
  const [genre, setGenre] = useState<GenreId | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [genreError, setGenreError] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // One press makes one song (REQ-7 AC2): a second submit while one is running does nothing.
    if (sending.current) return;
    const problem = checkNotes(notes);
    const nextNotesError = problem ? notesMessage(problem) : null;
    const nextGenreError = genre ? null : MESSAGES.genreMissing;
    setNotesError(nextNotesError);
    setGenreError(nextGenreError);
    if (nextNotesError) notesRef.current?.focus();
    if (nextNotesError || nextGenreError || !genre) return;

    sending.current = true;
    setBusy(true);
    setAlert(null);
    const outcome = await send(notes, genre);
    if ("code" in outcome) {
      // The notes are discarded once the takeaways are made (REQ-13 AC1). Next.js keeps this page
      // alive in the background after navigating, so the form is emptied rather than left holding them.
      setNotes("");
      setGenre(null);
      sending.current = false;
      setBusy(false);
      router.push(`/s/${outcome.code}`);
      return;
    }
    // The notes and genre stay as they are (REQ-4 AC5, REQ-11 AC3).
    if (outcome.error === "no_takeaways") setAlert(MESSAGES.noTakeaways);
    sending.current = false;
    setBusy(false);
  }

  return (
    <form className="make-form" noValidate onSubmit={submit}>
      {alert ? (
        <div className="alert" role="alert">
          <Icon name="alert" />
          <span className="alert-text">{alert}</span>
        </div>
      ) : null}
      <div className="field">
        <label className="field-label" htmlFor={notesId}>
          Your notes
        </label>
        <textarea
          ref={notesRef}
          className="input notes"
          id={notesId}
          name="notes"
          value={notes}
          onChange={(event) => {
            setNotes(event.target.value);
            setNotesError(null);
          }}
          aria-invalid={notesError ? true : undefined}
          aria-describedby={notesError ? `${notesErrorId} ${hintId}` : hintId}
        />
        {notesError ? (
          <div className="field-error" id={notesErrorId}>
            <Icon name="alert" small />
            {notesError}
          </div>
        ) : null}
        <div className="row row-between">
          <span className="field-hint" id={hintId}>
            {MESSAGES.notesHint}
          </span>
          <span className="counter">{formatCounter(countChars(notes))}</span>
        </div>
      </div>
      <GenreTiles
        name={`${id}-genre`}
        value={genre}
        onChange={(next) => {
          setGenre(next);
          setGenreError(null);
        }}
        error={genreError ?? undefined}
      />
      <button
        className="btn btn-primary btn-lg btn-block btn-make"
        type="submit"
        disabled={busy}
        aria-busy={busy ? true : undefined}
      >
        <Icon name="note" />
        Make my song
      </button>
    </form>
  );
}
