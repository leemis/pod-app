// The stream of a make (docs/spec.md, "The path of one request"): POST /api/songs sends one JSON
// line per stage as it starts, then a last line with the link code or an error code (REQ-7).
// The server writes it with encodeEvent; the browser reads it with readMakeStream.
import { z } from "zod";

/** The four stages, in order, with the words REQ-7 AC1 gives. */
export const STAGES = [
  { id: "reading", label: "Reading your notes" },
  { id: "takeaways", label: "Finding the takeaways" },
  { id: "lyrics", label: "Writing the lyrics" },
  { id: "recording", label: "Recording the song" },
] as const;

export type StageId = (typeof STAGES)[number]["id"];

/** The browser asks for the stream with this Accept type; other callers get one JSON reply. */
export const STREAM_TYPE = "application/x-ndjson";

const StageIds = z.enum(["reading", "takeaways", "lyrics", "recording"] as const satisfies readonly StageId[]);

export const StreamEvent = z.union([
  z.strictObject({ stage: StageIds }),
  z.strictObject({ code: z.string() }),
  z.strictObject({ error: z.strictObject({ code: z.string() }) }),
]);

export type StreamEvent = z.infer<typeof StreamEvent>;

const encoder = new TextEncoder();

export function encodeEvent(event: StreamEvent): Uint8Array {
  return encoder.encode(`${JSON.stringify(event)}\n`);
}

/** How a make ended: the new song's code, or an error code (null when there was none to read). */
export type MakeOutcome = { code: string } | { error: string | null };

/** A line that is not JSON, or not one of the events, is null. */
async function parseLine(line: string): Promise<StreamEvent | null> {
  const value: unknown = await new Response(line).json().catch(() => undefined);
  const parsed = StreamEvent.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/**
 * Reads the stream line by line, calling onStage for each stage, until the code or an error line.
 * A line that is not an event, or a stream that stops first, is a failure with no code.
 */
export async function readMakeStream(
  body: ReadableStream<Uint8Array>,
  onStage: (stage: StageId) => void,
): Promise<MakeOutcome> {
  const decoder = new TextDecoder();
  let buffered = "";
  const handle = async (line: string): Promise<MakeOutcome | undefined> => {
    if (line.trim() === "") return undefined;
    const event = await parseLine(line);
    if (!event) return { error: null };
    if ("stage" in event) {
      onStage(event.stage);
      return undefined;
    }
    if ("code" in event) return { code: event.code };
    return { error: event.error.code };
  };

  const reader = body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      buffered += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = buffered.split("\n");
      buffered = done ? "" : (lines.pop() ?? "");
      for (const line of lines) {
        const outcome = await handle(line);
        if (outcome) return outcome;
      }
      if (done) return { error: null };
    }
  } finally {
    reader.releaseLock();
  }
}
