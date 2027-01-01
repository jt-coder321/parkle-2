-- Parkle 2 analytics ingestion, v5 phase B (lockdown). Run only after phase A
-- (parkle2_ana_v5_ingest.sql) is live and the new client build is deployed.
--
-- Closes the open direct insert: after this, the only way to add analytics
-- rows is parkle2_ana_ingest. Old clients that still POST to
-- /rest/v1/parkle2_analytics get a permission error, keep their queue and
-- back off; gameplay is unaffected. Owner reads (parkle2_ana_read) are
-- security-definer functions and keep working.
begin;
drop policy if exists "anyone can add anonymous analytics" on public.parkle2_analytics;
-- no client role has SELECT on the table; the old open read policy goes too
drop policy if exists "anyone can read anonymous analytics" on public.parkle2_analytics;
revoke insert, update, delete, truncate, select, references, trigger on public.parkle2_analytics from public, anon, authenticated;
revoke all on sequence public.parkle2_analytics_id_seq from public, anon, authenticated;
commit;
