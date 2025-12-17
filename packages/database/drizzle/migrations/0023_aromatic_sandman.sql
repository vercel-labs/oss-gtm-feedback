CREATE TYPE "public"."entry_creation_source" AS ENUM('manual', 'slack', 'agent', 'autonomous');--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "creation_source" "entry_creation_source";