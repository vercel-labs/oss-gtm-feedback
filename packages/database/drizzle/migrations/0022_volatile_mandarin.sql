ALTER TABLE "feedback" ADD COLUMN "followers" uuid[] DEFAULT ARRAY[]::uuid[] NOT NULL;--> statement-breakpoint
CREATE INDEX "feedback_followers_idx" ON "feedback" USING gin ("followers");