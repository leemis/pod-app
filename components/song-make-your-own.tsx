import Link from "next/link";

// The Make your own link back to the make page (REQ-8 AC6, REQ-11 AC4), with the mockup's plus icon.
export function SongMakeYourOwn({ primary = false }: { primary?: boolean }) {
  return (
    <Link className={primary ? "btn btn-primary" : "btn btn-ghost"} href="/">
      <svg className="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </svg>
      Make your own
    </Link>
  );
}
