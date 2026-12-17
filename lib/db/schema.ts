// The one file in lib/db/ without `import 'server-only'`: drizzle-kit loads it outside Next.js.
// It imports only from drizzle-orm (rules/nextjs.md rule 6). Names are snake_case (rule 12).
// No column for notes, document text or file names (rule 16).
import { boolean, index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const songs = pgTable(
  "songs",
  {
    /** The link code: 10 random letters and digits. */
    code: text("code").primaryKey(),
    genre: text("genre").notNull(),
    /** Whether Surprise Me picked the genre. */
    surprise: boolean("surprise").notNull().default(false),
    takeaways: jsonb("takeaways").$type<string[]>().notNull(),
    lyrics: text("lyrics").notNull(),
    /** The audio file's address. */
    audioUrl: text("audio_url").notNull(),
    /** The maker's browser id; never shown or returned. */
    makerId: text("maker_id").notNull(),
    /** Time made. */
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("songs_created_at_idx").on(table.createdAt)],
);
