CREATE TABLE "sfdc_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type" text,
	"region_name" text,
	"arr" numeric DEFAULT '0.0',
	"is_enterprise" boolean DEFAULT false,
	"website" text,
	"logo" text,
	"link" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sfdc_opportunities" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"name" text NOT NULL,
	"arr" numeric DEFAULT '0.0',
	"stage" text,
	"close_date" timestamp,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "sfdc_opportunities" ADD CONSTRAINT "sfdc_opportunities_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "public"."sfdc_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sfdc_accounts_name_idx" ON "sfdc_accounts" USING btree ("name");--> statement-breakpoint
CREATE INDEX "sfdc_accounts_arr_idx" ON "sfdc_accounts" USING btree ("arr");--> statement-breakpoint
CREATE INDEX "sfdc_accounts_is_enterprise_idx" ON "sfdc_accounts" USING btree ("is_enterprise");--> statement-breakpoint
CREATE INDEX "sfdc_opportunities_account_idx" ON "sfdc_opportunities" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "sfdc_opportunities_arr_idx" ON "sfdc_opportunities" USING btree ("arr");--> statement-breakpoint
CREATE INDEX "sfdc_opportunities_stage_idx" ON "sfdc_opportunities" USING btree ("stage");--> statement-breakpoint
CREATE INDEX "sfdc_opportunities_close_date_idx" ON "sfdc_opportunities" USING btree ("close_date");