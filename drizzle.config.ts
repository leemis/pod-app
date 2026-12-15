import { defineConfig } from "drizzle-kit";

// drizzle-kit loads only lib/db/schema.ts, which imports nothing from lib/ and not server-only.
// Migrations use the direct (unpooled) address where Neon supplies one.
export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "",
  },
});
