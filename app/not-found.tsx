import { SongMakeYourOwn } from "@/components/song-make-your-own";
import { MESSAGES } from "@/lib/shared/messages";

// "We can't find this song" (REQ-11 AC4, docs/mockup.html#teammate-not-found). Shown for a song
// link that does not exist; expired and deleted songs reuse it (STR-14, STR-12).
export default function NotFound() {
  return (
    <main className="page">
      <div className="empty">
        <span className="empty-icon">
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        </span>
        <h1 className="empty-title">{MESSAGES.notFoundTitle}</h1>
        <p>{MESSAGES.notFoundBody}</p>
        <SongMakeYourOwn primary />
      </div>
    </main>
  );
}
