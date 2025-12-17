ALTER TABLE "feedback" ADD COLUMN "related_links" text[] DEFAULT ARRAY[]::text[] NOT NULL;--> statement-breakpoint
CREATE INDEX "feedback_related_links_idx" ON "feedback" USING gin ("related_links");