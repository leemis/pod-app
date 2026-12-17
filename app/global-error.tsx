"use client";

import "../docs/design/tokens.css";
import "../docs/design/components.css";
import "./app.css";

// Replaces the root layout when the layout itself fails.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="page">
          <div className="page-head">
            <h1>Notes to Song</h1>
          </div>
          <div>
            <button type="button" className="btn btn-primary" onClick={reset}>
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
