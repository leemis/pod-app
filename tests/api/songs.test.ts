import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { closePool, getPool } from "@/lib/db/client";

// POST /api/songs against the test database and the fake text model.
// The fake reads a marker in the notes: [fake-takeaways:N], [fake-takeaways:long] or [fake-takeaways:same];
// without one it uses the first sentences of the notes.

const SITE = "http://localhost:3000";

const NOTES = [
  "Q1 launch sync, Dec 14.",
  "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
  "Priya owns the onboarding checklist and the first draft is due Friday.",
  "Support gets a shared inbox before launch day.",
  "Dark mode is cut from this release.",
  "Next sync is Tuesday at 10 AM.",
  "Long tangent about the coffee machine, nobody decided anything about it at all.",
].join(" ");

const notesWith = (marker: string) => `${marker} ${"Filler words that only pad the notes out to length. ".repeat(5)}`;

type Init = { body?: unknown; origin?: string | null; cookie?: string; raw?: string };

function request({ body, origin = SITE, cookie, raw }: Init): Request {
  const headers = new Headers({ "content-type": "application/json", host: "localhost:3000" });
  if (origin !== null) headers.set("origin", origin);
  if (cookie) headers.set("cookie", cookie);
  return new Request(`${SITE}/api/songs`, {
    method: "POST",
    headers,
    body: raw ?? JSON.stringify(body),
  });
}

async function post(init: Init): Promise<Response> {
  const { POST } = await import("@/app/api/songs/route");
  return POST(request(init));
}

async function rowCount(): Promise<number> {
  const { rows } = await getPool().query("select count(*)::int as n from songs");
  return rows[0].n;
}

async function row(code: string) {
  const { rows } = await getPool().query("select * from songs where code = $1", [code]);
  return rows[0];
}

function quietLogs() {
  const out = vi.spyOn(console, "log").mockImplementation(() => {});
  const err = vi.spyOn(console, "error").mockImplementation(() => {});
  return () => [...out.mock.calls, ...err.mock.calls].map((c) => c.map(String).join(" ")).join("\n");
}

describe("POST /api/songs", () => {
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => closePool());

  it("makes a Country song: 201 with a 10-character code, a stored row and a visitor cookie", async () => {
    const logs = quietLogs();
    const res = await post({ body: { notes: NOTES, genre: "country" } });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(Object.keys(body)).toEqual(["code"]);
    expect(body.code).toMatch(/^[A-Za-z0-9]{10}$/);

    const cookie = res.headers.get("set-cookie") ?? "";
    const id = /visitor=([0-9a-f]{32})/.exec(cookie)?.[1];
    expect(id).toBeDefined();

    const saved = await row(body.code);
    expect(saved.genre).toBe("country");
    expect(saved.surprise).toBe(false);
    expect(saved.takeaways.length).toBeGreaterThanOrEqual(3);
    expect(saved.takeaways.length).toBeLessThanOrEqual(5);
    expect(saved.maker_id).toBe(id);
    expect(saved.created_at).toBeInstanceOf(Date);
    expect(Date.now() - saved.created_at.getTime()).toBeLessThan(60_000);

    // Notes are never stored or logged (REQ-13 AC1); the visitor id is never logged.
    expect(JSON.stringify(saved)).not.toContain("coffee machine");
    const lines = logs();
    expect(lines).not.toContain("payments fixes");
    expect(lines).not.toContain("Q1 launch sync");
    expect(lines).not.toContain(id);
    expect(lines).not.toContain(saved.takeaways[0]);
  });

  it("the songs table has no column for notes", async () => {
    const { rows } = await getPool().query(
      "select column_name from information_schema.columns where table_name = 'songs' order by column_name",
    );
    const names = rows.map((r: { column_name: string }) => r.column_name);
    expect(names).toEqual(expect.arrayContaining(["code", "genre", "surprise", "takeaways", "maker_id", "created_at"]));
    expect(names.some((n: string) => /note|text|document|file/.test(n))).toBe(false);
  });

  it("Surprise Me stores one of the five named genres and the Surprise Me flag", async () => {
    quietLogs();
    const res = await post({ body: { notes: NOTES, genre: "surprise" } });
    expect(res.status).toBe(201);
    const saved = await row((await res.json()).code);
    expect(["country", "pop", "metal", "rock", "christmas"]).toContain(saved.genre);
    expect(saved.surprise).toBe(true);
  });

  it("keeps the maker id of a valid visitor cookie and sets no new cookie", async () => {
    quietLogs();
    const id = "0123456789abcdef0123456789abcdef";
    const res = await post({ body: { notes: NOTES, genre: "pop" }, cookie: `visitor=${id}` });
    expect(res.status).toBe(201);
    expect(res.headers.get("set-cookie")).toBeNull();
    expect((await row((await res.json()).code)).maker_id).toBe(id);
  });

  it("treats a visitor cookie of 'abc' as none: a fresh 32-hex id, HttpOnly, Secure, SameSite=Lax", async () => {
    quietLogs();
    const res = await post({ body: { notes: NOTES, genre: "rock" }, cookie: "visitor=abc" });
    expect(res.status).toBe(201);
    const cookie = res.headers.get("set-cookie") ?? "";
    const id = /visitor=([0-9a-f]{32})/.exec(cookie)?.[1];
    expect(id).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect((await row((await res.json()).code)).maker_id).toBe(id);
  });

  it("2 takeaways from the model: 400 no_takeaways and no song", async () => {
    quietLogs();
    const before = await rowCount();
    const res = await post({ body: { notes: notesWith("[fake-takeaways:2]"), genre: "country" } });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: { code: "no_takeaways" } });
    expect(await rowCount()).toBe(before);
  });

  for (const [marker, what] of [
    ["[fake-takeaways:6]", "6 takeaways"],
    ["[fake-takeaways:long]", "a takeaway over 120 characters"],
    ["[fake-takeaways:same]", "two identical takeaways"],
  ]) {
    it(`${what} from the model: an error code only, and no song`, async () => {
      const logs = quietLogs();
      const before = await rowCount();
      const res = await post({ body: { notes: notesWith(marker), genre: "metal" } });
      expect(res.status).toBe(500);
      const text = await res.text();
      expect(JSON.parse(text)).toEqual({ error: { code: "takeaways_invalid" } });
      expect(text).not.toMatch(/fake|takeaway number|\bat\s.+:\d+/i);
      expect(await rowCount()).toBe(before);
      expect(logs()).not.toContain("Filler words");
    });
  }

  it("199 characters: 400 notes_too_short", async () => {
    const res = await post({ body: { notes: "n".repeat(199), genre: "country" } });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: { code: "notes_too_short" } });
  });

  it("empty and over-long notes: 400 with their codes", async () => {
    let res = await post({ body: { notes: "", genre: "country" } });
    expect(await res.json()).toEqual({ error: { code: "notes_empty" } });
    res = await post({ body: { notes: "n".repeat(100_001), genre: "country" } });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: { code: "notes_too_long" } });
  });

  it("an unknown genre: 400 genre_invalid", async () => {
    const before = await rowCount();
    const res = await post({ body: { notes: NOTES, genre: "polka" } });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: { code: "genre_invalid" } });
    expect(await rowCount()).toBe(before);
  });

  it("a body that is not JSON, or has the wrong shape: 400 bad_request", async () => {
    let res = await post({ raw: "notes=hello" });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: { code: "bad_request" } });
    res = await post({ body: { notes: 5, genre: "pop" } });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: { code: "bad_request" } });
  });

  it("no Origin header, or another site's: 403 and no song", async () => {
    const before = await rowCount();
    let res = await post({ body: { notes: NOTES, genre: "country" }, origin: null });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: { code: "forbidden_origin" } });
    res = await post({ body: { notes: NOTES, genre: "country" }, origin: "https://evil.example" });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: { code: "forbidden_origin" } });
    expect(await rowCount()).toBe(before);
  });
});
