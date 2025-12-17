ALTER TABLE "users" ADD COLUMN "name" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "emailVerified" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "phoneVerified" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "avatarUrl" varchar(500);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "providerId" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "sub" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "hd" varchar(255);--> statement-breakpoint