import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { closePool } from "@/lib/db/client";

// STR-6: a failed make answers { error: { code } } and nothing else: no stack trace and no
// provider message (REQ-11, rule 27). The fake music service fails on [fake-music:fail].

const SITE = "http://localhost:3000";
const NOTES = [
  "[fake-music:fail] Q1 launch sync, Dec 14.",
  "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
  "Priya owns the onboarding checklist and the first draft is due Friday.",
  "Support gets a shared inbox before launch day.",
  "Next sync is Tuesday at 10 AM.",
].join(" ");

// Words that would show a leak: the fake's own error text, an Error name, or a stack frame.
const LEAK = /fake music service failure|Error:|\bat\s+\S+\s*\(|\.ts:\d+|node_modules/i;

function request(accept?: string): Request {
  const headers = new Headers({ "content-type": "application/json", host: "localhost:3000", origin: SITE });
  if (accept) headers.set("accept", accept);
  return new Request(`${SITE}/api/songs`, {
    method: "POST",
    headers,
    body: JSON.stringify({ notes: NOTES, genre: "rock" }),
  });
}

describe("a failed make's reply", () => {
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => closePool());

  it("the music service fails: 500 with { error: { code: 'music_failed' } } only", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { POST } = await import("@/app/api/songs/route");
    const res = await POST(request());
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ error: { code: "music_failed" } });
    expect(text).not.toMatch(LEAK);
  });

  it("the music service fails while streaming: the last line is { error: { code } } only", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { POST } = await import("@/app/api/songs/route");
    const res = await POST(request("application/x-ndjson"));
    const text = await res.text();
    const lines = text.split("\n").filter(Boolean);
    expect(JSON.parse(lines.at(-1)!)).toEqual({ error: { code: "music_failed" } });
    expect(text).not.toMatch(LEAK);
  });

  it("an unexpected error: 500 with { error: { code: 'internal' } }, never its message or stack", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
    const { respondError, errorEvent } = await import("@/app/api/_respond");
    const thrown = new Error("provider said: rate limited, request id 42");
    const res = respondError(thrown);
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ error: { code: "internal" } });
    expect(text).not.toContain("provider said");
    expect(text).not.toMatch(LEAK);
    expect(errorEvent(thrown)).toEqual({ error: { code: "internal" } });
  });
});
