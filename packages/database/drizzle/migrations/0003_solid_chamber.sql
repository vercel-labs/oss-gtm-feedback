ALTER TABLE "images" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "images" CASCADE;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "images" text[] DEFAULT ARRAY[]::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "feedback" ADD COLUMN "images" text[] DEFAULT ARRAY[]::text[] NOT NULL;--> statement-breakpoint
CREATE INDEX "entries_images_idx" ON "entries" USING gin ("images");--> statement-breakpoint
CREATE INDEX "feedback_images_idx" ON "feedback" USING gin ("images");