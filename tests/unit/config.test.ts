import { describe, expect, it } from "vitest";
import { isOnVercel, readConfig } from "@/lib/config";

const DB = "postgres://postgres@127.0.0.1:5433/postgres";

describe("lib/config", () => {
  it("throws naming ANTHROPIC_API_KEY when it is missing and OUTSIDE_SERVICES is unset", () => {
    expect(() => readConfig({ DATABASE_URL: DB, ELEVENLABS_API_KEY: "k" })).toThrow(/ANTHROPIC_API_KEY/);
  });

  it("names every missing setting at once", () => {
    expect(() => readConfig({})).toThrow(/ANTHROPIC_API_KEY.*ELEVENLABS_API_KEY.*DATABASE_URL/);
  });

  it("refuses OUTSIDE_SERVICES=fake when VERCEL_ENV is production", () => {
    expect(() =>
      readConfig({
        OUTSIDE_SERVICES: "fake",
        VERCEL: "1",
        VERCEL_ENV: "production",
        DATABASE_URL: DB,
        BLOB_STORE_ID: "store",
        CRON_SECRET: "0123456789abcdef",
        ANTHROPIC_API_KEY: "k",
        ELEVENLABS_API_KEY: "k",
      }),
    ).toThrow(/OUTSIDE_SERVICES=fake.*production/);
  });

  it("accepts fakes without keys off production", () => {
    const config = readConfig({ OUTSIDE_SERVICES: "fake", DATABASE_URL: DB });
    expect(config.outsideServices).toBe("fake");
    expect(config.commit).toBe("local");
  });

  it("requires CRON_SECRET in production and BLOB_STORE_ID on Vercel", () => {
    expect(() =>
      readConfig({ VERCEL: "1", VERCEL_ENV: "production", DATABASE_URL: DB, ANTHROPIC_API_KEY: "k", ELEVENLABS_API_KEY: "k" }),
    ).toThrow(/BLOB_STORE_ID, CRON_SECRET/);
  });

  it("knows when it runs on Vercel", () => {
    expect(isOnVercel({ VERCEL: "1" })).toBe(true);
    expect(isOnVercel({ VERCEL_ENV: "preview" })).toBe(true);
    expect(isOnVercel({})).toBe(false);
  });
});
