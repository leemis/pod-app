"use client";

// The make form: notes box, live counter and genre tiles. Pressing Make my song
// checks the form in the browser (REQ-1, REQ-3). Sending the notes arrives in STR-2.
import { useId, useRef, useState, type FormEvent } from "react";

import type { GenreId } from "@/lib/shared/genres";
import { MESSAGES, notesMessage } from "@/lib/shared/messages";
import { checkNotes, countChars, formatCounter } from "@/lib/shared/notes";
import { GenreTiles } from "./genre-tiles";
import { Icon } from "./icon";

export function MakeForm() {
  const id = useId();
  const notesId = `${id}-notes`;
  const notesErrorId = `${id}-notes-error`;
  const hintId = `${id}-notes-hint`;

  const [notes, setNotes] = useState("");
  const [genre, setGenre] = useState<GenreId | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [genreError, setGenreError] = useState<string | null>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = checkNotes(notes);
    const nextNotesError = problem ? notesMessage(problem) : null;
    const nextGenreError = genre ? null : MESSAGES.genreMissing;
    setNotesError(nextNotesError);
    setGenreError(nextGenreError);
    if (nextNotesError) notesRef.current?.focus();
  }

  return (
    <form className="make-form" noValidate onSubmit={submit}>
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
      <button className="btn btn-primary btn-lg btn-block btn-make" type="submit">
        <Icon name="note" />
        Make my song
      </button>
    </form>
  );
}
