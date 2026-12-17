// Line icons from docs/mockup.html, drawn with the Clarity .icon class.
import type { ReactNode } from "react";

const PATHS = {
  note: (
    <>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </>
  ),
  hat: (
    <>
      <path d="M2 16c4 3 16 3 20 0" />
      <path d="M6 15.5 7.2 8.6C7.6 6.4 10 6 12 7.5c2-1.5 4.4-1.1 4.8 1.1L18 15.5" />
    </>
  ),
  sparkle: (
    <>
      <path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" />
      <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
    </>
  ),
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  guitar: (
    <>
      <path d="M13.5 10.5 20 4" />
      <path d="M18 2l4 4" />
      <path d="M11 10c-1.7-1.2-4.2-.9-5.4.9-.6.9-.6 2-1.9 2.6-1.1.5-1.6 2-.6 3.1l2.3 2.3c1.1 1 2.6.5 3.1-.6.6-1.3 1.7-1.3 2.6-1.9 1.8-1.2 2.1-3.7.9-5.4" />
      <circle cx="9" cy="15" r="1.5" />
    </>
  ),
  tree: (
    <>
      <path d="M12 2 7 9h3l-4 6h12l-4-6h3z" />
      <path d="M12 15v5" />
      <path d="M9 21h6" />
    </>
  ),
  shuffle: (
    <>
      <path d="M16 3h5v5" />
      <path d="M4 20 21 3" />
      <path d="M21 16v5h-5" />
      <path d="M15 15l6 6" />
      <path d="M4 4l5 5" />
    </>
  ),
  check: <path d="M5 12l5 5L20 7" />,
  link: (
    <>
      <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" />
      <path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
    </>
  ),
  circle: <circle cx="12" cy="12" r="8" />,
  doc: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6" />
      <path d="M9 17h6" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4" />
      <path d="M7 9l5-5 5 5" />
      <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </>
  ),
  x: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  play: <path d="M8 5v14l11-7z" />,
  pause: (
    <>
      <path d="M8 5v14" />
      <path d="M16 5v14" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16.5v.01" />
    </>
  ),
  offline: (
    <>
      <path d="M3 3l18 18" />
      <path d="M8.5 16.5a5 5 0 0 1 7 0" />
      <path d="M5 12.9a10 10 0 0 1 5.2-2.8" />
      <path d="M19 12.9a10 10 0 0 0-2.1-1.6" />
      <path d="M2 8.8a15 15 0 0 1 4.2-2.7" />
      <path d="M12 20h.01" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  small = false,
  fill = false,
  extra,
}: {
  name: IconName;
  small?: boolean;
  fill?: boolean;
  /** One more class from the mockup, such as stage-done. */
  extra?: string;
}) {
  const className = ["icon", small && "icon-sm", fill && "icon-fill", extra].filter(Boolean).join(" ");
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
