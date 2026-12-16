import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "../docs/design/tokens.css";
import "../docs/design/components.css";
import "./app.css";

export const metadata: Metadata = {
  title: "Notes to Song",
  description: "Turn your notes into a short song.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children, appbar }: Readonly<{ children: ReactNode; appbar: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="appbar">
          <Link className="brand" href="/">
            <span className="brand-mark">
              <svg className="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            </span>
            Notes to Song
          </Link>
          {appbar}
        </header>
        {children}
      </body>
    </html>
  );
}
