import { MakeForm } from "@/components/make-form";

// The make page (/): docs/mockup.html#maker-make-empty.
export default function MakePage() {
  return (
    <main className="page">
      <div className="page-head">
        <h1>Turn your notes into a song</h1>
        <p className="t-muted">
          Paste the rambling. We&apos;ll find the 3–5 points that matter and sing them back in about a minute.
        </p>
      </div>
      <MakeForm />
    </main>
  );
}
