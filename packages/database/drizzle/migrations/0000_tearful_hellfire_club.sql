CREATE TYPE "public"."feedback_status" AS ENUM('open', 'shipped', 'deprioritized');--> statement-breakpoint
CREATE TYPE "public"."severity" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TABLE "areas" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text,
	"description" text,
	"firehose_channel" text,
	CONSTRAINT "areas_name_key" UNIQUE("name"),
	CONSTRAINT "areas_slug_key" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"feedback_id" uuid NOT NULL,
	"creator" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	"is_pinned" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"feedback_id" uuid NOT NULL,
	"account_id" text,
	"opportunity_id" text,
	"severity" "severity",
	"description" text,
	"creator" uuid,
	"created_at" timestamp with time zone DEFAULT now(),
	"external_links" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"slug" text,
	CONSTRAINT "entries_feedback_slug_key" UNIQUE("feedback_id","slug")
);
--> statement-breakpoint
CREATE TABLE "feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"status" "feedback_status" DEFAULT 'open',
	"creator" uuid,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	"slug" text,
	"notes" text,
	CONSTRAINT "feedback_slug_key" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"feedback_id" uuid,
	"entry_id" uuid,
	"creator" uuid NOT NULL,
	"url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "product_areas" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text,
	"description" text,
	"firehose_channel" text,
	CONSTRAINT "product_areas_name_key" UNIQUE("name"),
	CONSTRAINT "product_areas_slug_key" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" varchar(255),
	"raw_user_meta_data" text,
	CONSTRAINT "users_email_key" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_creator_fkey" FOREIGN KEY ("creator") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "public"."feedback"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_creator_fkey" FOREIGN KEY ("creator") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "public"."feedback"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_creator_fkey" FOREIGN KEY ("creator") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "images" ADD CONSTRAINT "images_creator_fkey" FOREIGN KEY ("creator") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "images" ADD CONSTRAINT "images_entry_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "images" ADD CONSTRAINT "images_feedback_fk" FOREIGN KEY ("feedback_id") REFERENCES "public"."feedback"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comments_feedback_pinned_created_idx" ON "comments" USING btree ("feedback_id","is_pinned","created_at");--> statement-breakpoint
CREATE INDEX "entries_feedback_created_idx" ON "entries" USING btree ("feedback_id","created_at");--> statement-breakpoint
CREATE INDEX "entries_account_idx" ON "entries" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "entries_creator_idx" ON "entries" USING btree ("creator");--> statement-breakpoint
CREATE INDEX "feedback_creator_idx" ON "feedback" USING btree ("creator");--> statement-breakpoint
CREATE INDEX "feedback_updated_at_idx" ON "feedback" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "images_created_by_idx" ON "images" USING btree ("creator");--> statement-breakpoint
CREATE INDEX "images_deleted_idx" ON "images" USING btree ("deleted_at") WHERE (deleted_at IS NOT NULL);--> statement-breakpoint
CREATE INDEX "images_entry_active_idx" ON "images" USING btree ("entry_id","created_at") WHERE (deleted_at IS NULL);--> statement-breakpoint
CREATE INDEX "images_feedback_item_active_idx" ON "images" USING btree ("feedback_id","created_at") WHERE (deleted_at IS NULL);