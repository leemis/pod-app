// The time a song was made, as "Dec 14, 2026 at 3:36 PM": 12-hour clock, in the viewer's
// time zone (REQ-8 AC3). The song page calls it in the browser; a time zone may be named for tests.

export function formatMadeAt(when: Date, timeZone?: string): string {
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone });
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone });
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    time.formatToParts(when).find((p) => p.type === type)?.value ?? "";
  // Built from parts so the space before AM/PM is a plain space on every engine.
  return `${date.format(when)} at ${part("hour")}:${part("minute")} ${part("dayPeriod").toUpperCase()}`;
}
