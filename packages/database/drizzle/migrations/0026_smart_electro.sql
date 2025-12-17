ALTER TABLE "feedback" ADD COLUMN "related_feedback_id" uuid;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_related_feedback_id_fkey" FOREIGN KEY ("related_feedback_id") REFERENCES "public"."feedback"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feedback_related_feedback_id_idx" ON "feedback" USING btree ("related_feedback_id");