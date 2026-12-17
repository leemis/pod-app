"use client";

// The make form: drop area (STR-8), notes box, live counter and genre tiles. Pressing Make my song
// checks the form in the browser (REQ-1, REQ-3), then sends the notes and genre to POST /api/songs. While the
// server streams the stages, the progress screen takes the form's place (REQ-7, STR-5); the song
// page opens on the last line. A failure brings the form back as it was, with the REQ-11 message
// and Try again, which sends the notes and genre again (STR-6).
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import type { GenreId } from "@/lib/shared/genres";
import { ErrorReply, MadeReply } from "@/lib/shared/make-request";
import { MESSAGES, notesMessage } from "@/lib/shared/messages";
import { checkNotes, countChars, formatCounter } from "@/lib/shared/notes";
import { STAGES, STREAM_TYPE, readMakeStream, type MakeOutcome, type StageId } from "@/lib/shared/stream-events";
import { DropArea, type AddedDocument } from "./drop-area";
import { GenreTiles } from "./genre-tiles";
import { Icon } from "./icon";
import { ProgressScreen } from "./progress-screen";

/** How long each stage stays current on the progress screen, at least (BUG-30). */
const STAGE_HOLD_MS = 1500;

/** What the form shows above the notes after a failed make. */
type Alert = { text: string; icon: "alert" | "offline"; retry: boolean };

/**
 * The message for a failed make (REQ-11): no code means the server never answered, or the
 * connection dropped before the last line (AC1); any other code is a server error (AC2).
 */
function failureAlert(code: string | null): Alert {
  if (code === null) return { text: MESSAGES.offline, icon: "offline", retry: true };
  if (code === "no_takeaways") return { text: MESSAGES.noTakeaways, icon: "alert", retry: false };
  return { text: MESSAGES.makeFailed, icon: "alert", retry: true };
}

/**
 * Sends the make. A network failure, or a stream that stops before its last line, is { error: null }.
 * A reply the server sent that is neither a song nor an error code counts as a server error.
 */
async function send(notes: string, genre: GenreId, onStage: (stage: StageId) => void): Promise<MakeOutcome> {
  try {
    const res = await fetch("/api/songs", {
      method: "POST",
      headers: { "content-type": "application/json", accept: STREAM_TYPE },
      body: JSON.stringify({ notes, genre }),
    });
    if (res.ok && res.body && (res.headers.get("content-type") ?? "").startsWith(STREAM_TYPE)) {
      return await readMakeStream(res.body, onStage);
    }
    const body: unknown = await res.json().catch(() => undefined);
    const made = MadeReply.safeParse(body);
    if (res.ok && made.success) return { code: made.data.code };
    const failed = ErrorReply.safeParse(body);
    return { error: failed.success ? failed.data.error.code : "internal" };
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
  const [alert, setAlert] = useState<Alert | null>(null);
  const [busy, setBusy] = useState(false);
  // The dropped document whose text is in the box (REQ-2 AC3), and whether one is being read (AC8).
  // Kept here, not in the drop area, so a failed make brings it back as it was (REQ-11 AC3).
  const [addedDoc, setAddedDoc] = useState<AddedDocument | null>(null);
  const [reading, setReading] = useState(false);
  // The progress screen: the genre being made and the index of the stage under way.
  const [making, setMaking] = useState<{ genre: GenreId; current: number } | null>(null);
  const sending = useRef(false);
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  // Stage lines can arrive together, so each stage stays current for STAGE_HOLD_MS before the next
  // shows (BUG-30). Stages wait their turn in `shown`; a new make or a failure bumps `round`, which
  // drops what is still waiting. The make itself never waits.
  const shown = useRef<Promise<void>>(Promise.resolve());
  const round = useRef(0);

  // When a failed make brings the form back, focus moves to its message (REQ-12), or to the make
  // button when there is none.
  useEffect(() => {
    if (making || !refocus.current) return;
    refocus.current = false;
    (alertRef.current ?? buttonRef.current)?.focus();
    // A make that fails before any stage never shows the progress screen, so the alert also triggers this.
  }, [making, alert]);

  // If Next.js keeps this page while the song page shows, coming back shows the form, not the
  // finished progress screen.
  useEffect(
    () => () => {
      round.current += 1;
      setMaking(null);
    },
    [],
  );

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
    const picked = genre;
    const mine = ++round.current;
    shown.current = Promise.resolve();
    const outcome = await send(notes, picked, (stage) => {
      shown.current = shown.current.then(() => {
        if (round.current !== mine) return;
        setMaking({ genre: picked, current: STAGES.findIndex((s) => s.id === stage) });
        return new Promise((resolve) => setTimeout(resolve, STAGE_HOLD_MS));
      });
    });
    // The song page opens once the last stage has had its time.
    if ("code" in outcome) await shown.current;
    if (round.current !== mine) return;
    if ("code" in outcome) {
      // The notes are discarded once the takeaways are made (REQ-13 AC1). Next.js keeps this page
      // alive in the background after navigating, so the form is emptied rather than left holding them.
      // Every stage is checked while the song page opens.
      setMaking({ genre: picked, current: STAGES.length });
      setNotes("");
      setGenre(null);
      setAddedDoc(null);
      sending.current = false;
      setBusy(false);
      router.push(`/s/${outcome.code}`);
      return;
    }
    // The progress screen closes; the notes and genre stay as they are (REQ-4 AC5, REQ-11 AC3).
    round.current += 1;
    refocus.current = true;
    setMaking(null);
    setAlert(failureAlert(outcome.error));
    sending.current = false;
    setBusy(false);
  }

  if (making) return <ProgressScreen genre={making.genre} current={making.current} />;

  return (
    <form ref={formRef} className="make-form" noValidate onSubmit={submit}>
      {alert ? (
        <div ref={alertRef} className="alert" role="alert" tabIndex={-1}>
          <Icon name={alert.icon} />
          <span className="alert-text">{alert.text}</span>
          {alert.retry ? (
            // Try again sends the notes and genre again, through the same checks as Make my song.
            <button className="btn btn-secondary" type="button" onClick={() => formRef.current?.requestSubmit()}>
              {MESSAGES.tryAgain}
            </button>
          ) : null}
        </div>
      ) : null}
      {/* Above the notes box, as in docs/mockup.html#maker-make-file: the text it adds shows below it. */}
      <DropArea
        added={addedDoc}
        onAdded={(text, added) => {
          // The document's text replaces the box's content (REQ-2 AC3) and is checked like typed notes (AC7).
          setNotes(text);
          setNotesError(null);
          setAddedDoc(added);
        }}
        onRemove={() => {
          setAddedDoc(null);
          setNotes("");
          setNotesError(null);
        }}
        onReadingChange={setReading}
      />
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
        ref={buttonRef}
        className="btn btn-primary btn-lg btn-block btn-make"
        type="submit"
        disabled={busy || reading}
        aria-busy={busy || reading ? true : undefined}
      >
        <Icon name="note" />
        Make my song
      </button>
    </form>
  );
}
