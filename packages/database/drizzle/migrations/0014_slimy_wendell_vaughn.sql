ALTER TABLE "feedback" ALTER COLUMN "status" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "sfdc_accounts" ALTER COLUMN "arr" SET DATA TYPE numeric(14, 2);--> statement-breakpoint
ALTER TABLE "sfdc_accounts" ALTER COLUMN "arr" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "sfdc_opportunities" ALTER COLUMN "arr" SET DATA TYPE numeric(14, 2);--> statement-breakpoint
ALTER TABLE "sfdc_opportunities" ALTER COLUMN "arr" DROP DEFAULT;