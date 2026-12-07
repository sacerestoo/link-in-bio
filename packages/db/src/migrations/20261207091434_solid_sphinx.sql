-- Retain existing rows and constraints while marking the table as legacy.
ALTER TABLE "provider_tokens" RENAME TO "provider_tokens_legacy";
