import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { getPool, closePool } from "@/lib/db/client";

function migrate() {
  return spawnSync(process.execPath, ["node_modules/drizzle-kit/bin.cjs", "migrate"], { encoding: "utf8" });
}

async function snapshot() {
  const pool = getPool();
  const applied = await pool.query("select hash from drizzle.__drizzle_migrations order by id");
  const columns = await pool.query(
    "select column_name, data_type, is_nullable from information_schema.columns where table_name = 'songs' order by column_name",
  );
  return { applied: applied.rows, columns: columns.rows };
}

describe("migrations", () => {
  afterAll(() => closePool());

  it("creates the songs table with the columns the spec lists", async () => {
    expect(migrate().status).toBe(0);
    const { columns } = await snapshot();
    expect(columns.map((c) => c.column_name)).toEqual([
      "audio_url",
      "code",
      "created_at",
      "genre",
      "lyrics",
      "maker_id",
      "surprise",
      "takeaways",
    ]);
  });

  it("applied twice, the second run succeeds and changes nothing", async () => {
    const first = migrate();
    expect(first.status, first.stderr).toBe(0);
    const before = await snapshot();
    const journal = readdirSync("drizzle").filter((name) => name.endsWith(".sql"));
    expect(before.applied).toHaveLength(journal.length);

    const second = migrate();
    expect(second.status, second.stderr).toBe(0);
    expect(await snapshot()).toEqual(before);
  });
});
