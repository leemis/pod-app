// The only caller of console (rules/nextjs.md rule 9). One JSON line per event.
// Fields are limited to an event name, a song code, an error code, a route and durations:
// never notes, takeaways, lyrics or a visitor id.

export type LogFields = {
  song?: string;
  code?: string;
  route?: string;
  ms?: number;
};

function write(level: "info" | "error", event: string, fields: LogFields): void {
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...fields });
  if (level === "error") console.error(line);
  else console.log(line);
}

export const log = {
  info(event: string, fields: LogFields = {}): void {
    write("info", event, fields);
  },
  error(event: string, fields: LogFields = {}): void {
    write("error", event, fields);
  },
};
