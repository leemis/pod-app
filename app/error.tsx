"use client";

// Shown when a page fails. The PRD's wording for failures arrives with STR-6 (lib/shared/messages.ts).
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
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
  );
}
