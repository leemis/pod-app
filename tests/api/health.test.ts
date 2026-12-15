import { afterEach, describe, expect, it, vi } from "vitest";

// The worked example's API contract test: GET /api/health against the test database.

async function loadRoute() {
  vi.resetModules();
  return import("@/app/api/health/route");
}

describe("GET /api/health", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("answers 200 with status ok and the commit when the database is up", async () => {
    const { GET } = await loadRoute();
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", commit: "local" });
  });

  it("returns the deployed commit", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "abc1234");
    const { GET } = await loadRoute();
    const res = await GET();
    expect(await res.json()).toEqual({ status: "ok", commit: "abc1234" });
  });

  it("answers 503 with only an error code, and logs one line, when the database is unreachable", async () => {
    const unreachable = "postgres://postgres:hunter2@127.0.0.1:1/postgres";
    vi.stubEnv("DATABASE_URL", unreachable);
    const out = vi.spyOn(console, "log").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { GET } = await loadRoute();

    const res = await GET();
    expect(res.status).toBe(503);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ error: { code: "db_unavailable" } });
    expect(text).not.toContain("postgres://");
    expect(text).not.toContain("hunter2");
    expect(text).not.toMatch(/\bat\s.+:\d+/); // no stack frame

    const lines = [...out.mock.calls, ...err.mock.calls].map((c) => String(c[0]));
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain("hunter2");
  });
});
