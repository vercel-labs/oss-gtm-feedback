ALTER TABLE "feedback" ADD COLUMN "area_ids" varchar(36)[] DEFAULT ARRAY[]::varchar[] NOT NULL;--> statement-breakpoint
CREATE INDEX "feedback_area_ids_idx" ON "feedback" USING gin ("area_ids");