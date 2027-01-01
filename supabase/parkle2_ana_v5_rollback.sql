-- Parkle 2 analytics ingestion, v5 rollback. Never reopens direct inserts.
--
-- Step 1, safe disable (use this first, instant, reversible):
--   update public.parkle2_ana_cfg set enabled = false, updated_at = now() where id;
-- Clients get {"code":"disabled"}, keep their local queue and retry in an hour.
-- Re-enable with enabled = true.
--
-- Step 2, remove the v5 objects (only if the function itself must go). With
-- phase B applied, analytics ingestion is simply off afterwards: clients see a
-- 404 for the RPC, keep their queue and back off. Stored analytics rows are
-- untouched. Do NOT re-grant INSERT on parkle2_analytics to anon or
-- authenticated: that reopens the spam path this release closed.
begin;
drop function if exists public.parkle2_ana_ingest(text, jsonb);
drop function if exists public.parkle2_ana_health(integer);
drop function if exists public.parkle2_ana_row_reason(jsonb);
drop table if exists public.parkle2_ana_batches;
drop table if exists public.parkle2_ana_rate;
drop table if exists public.parkle2_ana_daily;
drop table if exists public.parkle2_ana_cfg;
-- parkle2_analytics_pid_created is a plain index; keeping it is harmless.
commit;
