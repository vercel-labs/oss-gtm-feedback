ALTER TABLE "entries" ALTER COLUMN "creation_source" SET DATA TYPE text;--> statement-breakpoint
UPDATE "entries" SET "creation_source" = 'manual' WHERE "creation_source" IS NULL;--> statement-breakpoint
ALTER TABLE "entries" ALTER COLUMN "creation_source" SET DEFAULT 'manual'::text;--> statement-breakpoint
DROP TYPE "public"."entry_creation_source";--> statement-breakpoint
CREATE TYPE "public"."entry_creation_source" AS ENUM('manual', 'agent');--> statement-breakpoint
ALTER TABLE "entries" ALTER COLUMN "creation_source" SET DEFAULT 'manual'::"public"."entry_creation_source";--> statement-breakpoint
ALTER TABLE "entries" ALTER COLUMN "creation_source" SET DATA TYPE "public"."entry_creation_source" USING COALESCE("creation_source"::"public"."entry_creation_source", 'manual'::"public"."entry_creation_source");--> statement-breakpoint
ALTER TABLE "entries" ALTER COLUMN "creation_source" SET NOT NULL;