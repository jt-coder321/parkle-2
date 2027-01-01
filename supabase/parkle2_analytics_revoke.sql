-- Parkle 2 analytics ingestion hardening — FINAL deployment step.
--
-- Apply ONLY after:
--   1. parkle2_analytics_ingest.sql has been applied to production, and
--   2. the client build that submits through parkle2_ana_ingest is live.
--
-- This removes the unrestricted direct-insert path. Older clients lose
-- analytics submissions at this point (their POSTs are refused) but play
-- normally: the queue is local, capped, and every failure path in the
-- client is silent with backoff. There is deliberately no legacy path.
--
-- Reads are untouched: parkle2_ana_read / parkle2_ana_read_v4_private and
-- the owner gate keep working exactly as before. (Direct table SELECT was
-- never granted to the anon/authenticated roles; the permissive SELECT
-- policy is inert without a grant and is left in place to keep this step
-- minimal and reviewable.)

begin;

drop policy if exists "anyone can add anonymous analytics" on public.parkle2_analytics;
revoke insert on table public.parkle2_analytics from anon, authenticated;

commit;
