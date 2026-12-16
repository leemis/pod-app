import { describe, expect, it } from "vitest";
import { STAGES, STREAM_TYPE, encodeEvent, readMakeStream, type StageId } from "@/lib/shared/stream-events";

// STR-5: the stream of a make, one JSON line per stage then a final line (REQ-7 AC1, AC3).
// The browser reads it with readMakeStream; the server writes it with encodeEvent.

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

async function read(chunks: string[]) {
  const seen: StageId[] = [];
  const outcome = await readMakeStream(streamOf(chunks), (stage) => seen.push(stage));
  return { seen, outcome };
}

const FULL = [
  '{"stage":"reading"}\n',
  '{"stage":"takeaways"}\n',
  '{"stage":"lyrics"}\n',
  '{"stage":"recording"}\n',
  '{"code":"Ab3dEf7hJk"}\n',
];

describe("the make stream", () => {
  it("names the four stages in order with the PRD's words", () => {
    expect(STAGES.map((s) => s.label)).toEqual([
      "Reading your notes",
      "Finding the takeaways",
      "Writing the lyrics",
      "Recording the song",
    ]);
    expect(STAGES.map((s) => s.id)).toEqual(["reading", "takeaways", "lyrics", "recording"]);
  });

  it("is newline-delimited JSON", () => {
    expect(STREAM_TYPE).toBe("application/x-ndjson");
    expect(new TextDecoder().decode(encodeEvent({ stage: "lyrics" }))).toBe('{"stage":"lyrics"}\n');
    expect(new TextDecoder().decode(encodeEvent({ code: "Ab3dEf7hJk" }))).toBe('{"code":"Ab3dEf7hJk"}\n');
    expect(new TextDecoder().decode(encodeEvent({ error: { code: "music_failed" } }))).toBe(
      '{"error":{"code":"music_failed"}}\n',
    );
  });

  it("reports each stage in order, then the code", async () => {
    const { seen, outcome } = await read(FULL);
    expect(seen).toEqual(["reading", "takeaways", "lyrics", "recording"]);
    expect(outcome).toEqual({ code: "Ab3dEf7hJk" });
  });

  it("reads lines split across chunks, and several lines in one chunk", async () => {
    const text = FULL.join("");
    const { seen, outcome } = await read([text.slice(0, 7), text.slice(7, 30), text.slice(30, 31), text.slice(31)]);
    expect(seen).toEqual(["reading", "takeaways", "lyrics", "recording"]);
    expect(outcome).toEqual({ code: "Ab3dEf7hJk" });

    const together = await read([FULL.slice(0, 3).join(""), FULL.slice(3).join("")]);
    expect(together.seen).toEqual(["reading", "takeaways", "lyrics", "recording"]);
  });

  it("a final line without a newline still counts", async () => {
    const { outcome } = await read([...FULL.slice(0, 4), '{"code":"Ab3dEf7hJk"}']);
    expect(outcome).toEqual({ code: "Ab3dEf7hJk" });
  });

  it("an error line ends the make with its code", async () => {
    const { seen, outcome } = await read([FULL[0], FULL[1], '{"error":{"code":"no_takeaways"}}\n']);
    expect(seen).toEqual(["reading", "takeaways"]);
    expect(outcome).toEqual({ error: "no_takeaways" });
  });

  it("a stream that stops before its last line is a failure with no code", async () => {
    const { seen, outcome } = await read(FULL.slice(0, 3));
    expect(seen).toEqual(["reading", "takeaways", "lyrics"]);
    expect(outcome).toEqual({ error: null });
  });

  it("a line that is not one of the events is a failure with no code", async () => {
    expect((await read([FULL[0], "<html>oops</html>\n"])).outcome).toEqual({ error: null });
    expect((await read([FULL[0], '{"stage":"mixing"}\n'])).outcome).toEqual({ error: null });
  });
});
