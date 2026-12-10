CREATE TYPE "public"."custom_domain_status" AS ENUM('pending', 'active', 'disconnecting');--> statement-breakpoint
CREATE TABLE "custom_domains" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page_id" text,
	"hostname" text NOT NULL,
	"cloudflare_hostname_id" text,
	"status" "custom_domain_status" DEFAULT 'pending' NOT NULL,
	"last_checked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "custom_domains_hostname_canonical" CHECK (char_length("custom_domains"."hostname") between 1 and 253 and "custom_domains"."hostname" = lower("custom_domains"."hostname") and right("custom_domains"."hostname", 1) <> '.'),
	CONSTRAINT "custom_domains_active_has_cloudflare_id" CHECK ("custom_domains"."status" <> 'active' or "custom_domains"."cloudflare_hostname_id" is not null)
);
--> statement-breakpoint
ALTER TABLE "custom_domains" ADD CONSTRAINT "custom_domains_page_id_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "custom_domains_page_id_unique" ON "custom_domains" USING btree ("page_id");--> statement-breakpoint
CREATE UNIQUE INDEX "custom_domains_hostname_unique" ON "custom_domains" USING btree ("hostname");--> statement-breakpoint
CREATE UNIQUE INDEX "custom_domains_cloudflare_id_unique" ON "custom_domains" USING btree ("cloudflare_hostname_id");