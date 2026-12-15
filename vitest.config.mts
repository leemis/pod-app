import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      // server-only throws outside Next.js; Vitest gets an empty module (rule 39).
      { find: /^server-only$/, replacement: `${root}tests/fixtures/empty-module.ts` },
      { find: /^@\//, replacement: root },
    ],
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/api/**/*.test.ts"],
    environment: "node",
    // One PGlite server with a few connections: files run one at a time.
    fileParallelism: false,
    testTimeout: 60_000,
    env: {
      OUTSIDE_SERVICES: "fake",
      DATABASE_URL: process.env.DATABASE_URL ?? "postgres://postgres@127.0.0.1:5433/postgres",
    },
  },
});
