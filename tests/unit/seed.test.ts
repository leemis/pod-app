import { spawnSync } from "node:child_process";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { closePool, getPool } from "@/lib/db/client";

async function songCount(): Promise<number> {
  const result = await getPool().query("select count(*)::int as n from songs");
  return result.rows[0].n;
}

describe("npm run seed", () => {
  afterEach(() => vi.unstubAllEnvs());
  afterAll(() => closePool());

  for (const name of ["VERCEL", "VERCEL_ENV"]) {
    it(`refuses to run when ${name} is set, writing no rows`, async () => {
      const before = await songCount();
      vi.stubEnv(name, name === "VERCEL" ? "1" : "preview");
      const run = spawnSync("npm", ["run", "seed"], { encoding: "utf8", shell: true });
      expect(run.status).not.toBe(0);
      expect(run.stderr).toMatch(/refus/i);
      expect(await songCount()).toBe(before);
    });
  }

  it("adds sample songs locally, and running it again adds nothing more", async () => {
    const first = spawnSync("npm", ["run", "seed"], { encoding: "utf8", shell: true });
    expect(first.status, first.stderr).toBe(0);
    const after = await songCount();
    expect(after).toBeGreaterThan(0);
    const again = spawnSync("npm", ["run", "seed"], { encoding: "utf8", shell: true });
    expect(again.status, again.stderr).toBe(0);
    expect(await songCount()).toBe(after);
  });
});
