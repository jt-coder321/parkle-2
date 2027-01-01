-- Parkle 2 analytics ingestion hardening — rollback / safe-disable.
--
-- SAFE-DISABLE (the default rollback): turn ingestion OFF by revoking the
-- RPC from client roles. This never restores the unrestricted direct-insert
-- path: if the release must be undone after
-- parkle2_analytics_revoke.sql has been applied, analytics simply stop
-- until a fixed build ships. Player saves, ownership, recovery, purchases
-- and gameplay are unaffected either way (analytics is a background,
-- best-effort pipeline; the client queues locally and backs off silently).

begin;

revoke execute on function public.parkle2_ana_ingest(text, jsonb) from authenticated;

commit;

-- ---------------------------------------------------------------------------
-- FULL REMOVAL (optional, only if the whole release is abandoned before
-- the revoke step runs; run manually, statement by statement):
--
--   drop function if exists public.parkle2_ana_ingest(text, jsonb);
--   drop function if exists public.parkle2_ana_rate_take(uuid, integer, bigint);
--   drop function if exists public.parkle2_ana_row(jsonb);
--   drop function if exists public.parkle2_ana_meta_cleanup(integer, integer);
--   drop table if exists public.parkle2_ana_batches;
--   drop table if exists public.parkle2_ana_rate;
--   drop index if exists public.parkle2_analytics_created_idx;
--
-- Note: removing these objects does not reopen direct analytics inserts.
-- The pre-release exposure (anon INSERT grant + permissive policy) is
-- restored only by deliberately re-running the statements in
-- parkle2_analytics_revoke.sql in reverse, which no rollback should do
-- silently.
-- ---------------------------------------------------------------------------
