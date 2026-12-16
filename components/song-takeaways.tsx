// The takeaways as a numbered list (REQ-8 AC3), shown as text, never as HTML (rule 35).
export function SongTakeaways({ takeaways }: { takeaways: string[] }) {
  return (
    <div className="stack">
      <h3>Key takeaways</h3>
      <ol className="list group">
        {takeaways.map((takeaway, i) => (
          <li className="list-item" key={i}>
            <span className="takeaway-num" aria-hidden="true">
              {i + 1}
            </span>
            <span className="list-item-body">{takeaway}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
