import { afterEach, describe, expect, it, vi } from "vitest";

// The worked example's unit test: lib/songs/health.ts with lib/db replaced.
vi.mock("@/lib/db/songs", () => ({ countLiveSongs: vi.fn() }));

import { countLiveSongs } from "@/lib/db/songs";
import { SongError } from "@/lib/shared/errors";
import { checkHealth } from "@/lib/songs/health";

describe("checkHealth", () => {
  afterEach(() => vi.restoreAllMocks());

  it("reports ok with the commit when the database answers", async () => {
    vi.mocked(countLiveSongs).mockResolvedValue(3);
    await expect(checkHealth()).resolves.toEqual({ status: "ok", commit: "local" });
  });

  it("throws db_unavailable and logs one line when the database does not answer", async () => {
    vi.mocked(countLiveSongs).mockRejectedValue(new Error("connect ECONNREFUSED postgres://secret@host"));
    const out = vi.spyOn(console, "log").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});

    const failure = await checkHealth().catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(SongError);
    expect((failure as SongError).code).toBe("db_unavailable");

    const lines = [...out.mock.calls, ...err.mock.calls].map((c) => String(c[0]));
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({ event: "health_failed", code: "db_unavailable" });
    expect(lines[0]).not.toContain("postgres://");
  });
});
