-- REVIEW DRAFT ONLY: not registered in the Drizzle migration journal.
-- Keep the original migration files and journal rows. This draft assumes
-- 20261130090301_colossal_toro was applied. It does not change Bento.
--
-- Before registering: align the Drizzle schema and snapshot with the archive
-- table name, and verify on a clone.

BEGIN;

-- Remove the active table name but retain its rows and constraints.
ALTER TABLE public.provider_tokens RENAME TO provider_tokens_legacy;

COMMIT;
