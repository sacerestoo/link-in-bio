CREATE TABLE "provider_tokens" (
	"provider" text PRIMARY KEY NOT NULL,
	"token_ciphertext" text,
	"initialization_vector" text,
	"credential_fingerprint" text NOT NULL,
	"token_fingerprint" text,
	"expires_at" timestamp with time zone,
	"status" text NOT NULL,
	"last_refreshed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
