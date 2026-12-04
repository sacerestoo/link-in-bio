UPDATE "bento_items"
SET "data" = jsonb_build_object('url', "data" ->> 'schedulingUrl'), "type" = 'link'
WHERE "type" = 'calendly';--> statement-breakpoint
UPDATE "bento_items"
SET "type" = 'link'
WHERE "type" IN ('rss', 'spotify', 'tweet');--> statement-breakpoint
ALTER TABLE "bento_items" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."bento_block_type";--> statement-breakpoint
CREATE TYPE "public"."bento_block_type" AS ENUM('section', 'media', 'map', 'link', 'text');--> statement-breakpoint
ALTER TABLE "bento_items" ALTER COLUMN "type" SET DATA TYPE "public"."bento_block_type" USING "type"::"public"."bento_block_type";
