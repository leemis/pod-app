CREATE TABLE "songs" (
	"code" text PRIMARY KEY NOT NULL,
	"genre" text NOT NULL,
	"surprise" boolean DEFAULT false NOT NULL,
	"takeaways" jsonb NOT NULL,
	"lyrics" text NOT NULL,
	"audio_url" text NOT NULL,
	"maker_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "songs_created_at_idx" ON "songs" USING btree ("created_at");