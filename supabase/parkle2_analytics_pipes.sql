-- Parkle 2 analytics pipes fix (Dec 30, 2026).
-- Server half of the client fix for the analytics accuracy audit
-- (~/workspace/parkle-preview/analytics-audit/report.md, findings
-- F1/F2/F3/F6/F8/F9). Apply in the Supabase SQL editor for project
-- "parkle" (ref gnlpbhihamjplrsmkrdt), IN THIS ORDER:
--
--   PART 0  Read-only settling queries. Run FIRST, copy the results
--           back to the Parkle 2 chat before changing anything. They
--           settle which booster CHECK is actually live, which pids
--           exist in analytics, whether the Champion Cup 1,200 was a
--           duplicate delivery, and the session duplication factor.
--   PART 1  The changes (idempotent where practical).
--   PART 2  Probes: prove a legitimate fast win now lands, a
--           beyond-human row still fails, and a duplicate event_id
--           is absorbed. Then clean the probe rows up.
--
-- The client half (per-row poison isolation + dead-letter, event ids
-- with ignore-duplicates posts, day-keyed balance freshness) ships in
-- the analytics-pipes build. The client tolerates this SQL not being
-- applied yet: a rejection naming event_id flips it to legacy posts
-- without the column for that session, so order is safe either way,
-- but idempotency only exists once PART 1a is in.

-- =====================================================================
-- PART 0 — SETTLING QUERIES (read-only; run first, report results)
-- =====================================================================

-- Q0 (settles audit F9): the two records of the live booster CHECK
-- disagree — the Dec 30 12:11 PM dump says '^[A-Za-z0-9_:\-./ ]*$'
-- (no '+'), the shipped client validator says '^[a-z0-9_+:-]{1,40}$'.
-- This read is the ground truth for both the booster and pace checks.
select conname, pg_get_constraintdef(oid) as def
  from pg_constraint
 where conname in ('parkle2_analytics_booster_check',
                   'parkle2_analytics_pace_check');

-- Q0b: rows already stored whose booster would NOT fit the client
-- charset '^[a-z0-9_+:-]{1,40}$'. PART 1b adds the normalized check as
-- NOT VALID (new writes enforced immediately, old rows unscanned)
-- precisely so this count can be non-zero without blocking the fix;
-- run the VALIDATE line in PART 1b only after this count is 0 or the
-- offending rows are understood.
select count(*) as rows_outside_client_charset
  from public.parkle2_analytics
 where booster is not null
   and booster !~ '^[a-z0-9_+:-]{1,40}$';

-- Q1 (settles PLAYERS identity + the 40k truncation question):
-- every pid in the table, its names, row count and span; plus the
-- table total; plus whether RageChill's pid has any rows at all.
select pid, pname, count(*) as rows,
       min(created_at) as first_row, max(created_at) as last_row
  from public.parkle2_analytics
 group by pid, pname
 order by rows desc;
select count(*) as total_rows from public.parkle2_analytics;
select count(*) as ragechill_rows
  from public.parkle2_analytics
 where pid = '49509896fb1cfde735c0731af1205015';

-- Q3 (settles the Champion Cup 1,200): one pid with two identical
-- 600 rows close together = duplicate delivery of one purchase.
-- Two pids = two buyers, and the tile was an honest all-players total.
select pid, amount, count, created_at
  from public.parkle2_analytics
 where event = 'coin_spend'
   and booster = 'flair:badge:cup'
 order by created_at;

-- Q2 (settles the SESSIONS inflation factor): identical folded
-- session rows stored more than once are proven duplicate deliveries.
-- Substitute the viewer's local date for 'YYYY-MM-DD' to scope to
-- today, or drop the booster filter to see every day at once.
select pid, booster, count, amount, count(*) as copies,
       min(created_at) as first_copy, max(created_at) as last_copy
  from public.parkle2_analytics
 where event = 'session'
   and booster = 'YYYY-MM-DD'
 group by pid, booster, count, amount
 having count(*) > 1
 order by copies desc;

-- Q4 (settles the write guard's real caps): the guard was applied
-- from the dashboard and is not in this repo; read its definition
-- and compare its amount caps / rate limit against what the client
-- emits (largest single amount: 600, a flair spend).
select p.proname, pg_get_functiondef(p.oid) as def
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname like 'parkle2%guard%';
select tgname, pg_get_triggerdef(oid) as def
  from pg_trigger
 where tgrelid = 'public.parkle2_analytics'::regclass
   and not tgisinternal;

-- =====================================================================
-- PART 1 — CHANGES
-- =====================================================================

-- 1a. Idempotency (audit fix 2): a nullable event_id with a unique
-- index. Existing rows keep NULL; Postgres treats NULLs as distinct,
-- so the index builds over them without conflict. The client posts
-- with on_conflict=event_id + resolution=ignore-duplicates, so a
-- re-sent folded row (same deterministic event_id) is absorbed.
alter table public.parkle2_analytics
  add column if not exists event_id text;
create unique index if not exists parkle2_analytics_event_id_key
  on public.parkle2_analytics (event_id);

-- 1b. Booster charset (audit fix 4): settle on ONE rule — the
-- shipped client validator's '^[a-z0-9_+:-]{1,40}$'. Every label the
-- current client emits fits it (booster keys, '+'-joined win combos,
-- session day strings, 's3:seg5' spin labels, 'shop:deal',
-- 'cat:badges', 'js:*' / 'crash:*' error labels), including the '+'
-- combos that Record A would have rejected. Added NOT VALID: new
-- writes are enforced immediately; stored rows are not scanned, so
-- legacy rows outside the charset (see Q0b) cannot block the fix.
alter table public.parkle2_analytics
  drop constraint if exists parkle2_analytics_booster_check;
alter table public.parkle2_analytics
  add constraint parkle2_analytics_booster_check
  check (booster is null or booster ~ '^[a-z0-9_+:-]{1,40}$')
  not valid;
-- After Q0b reports 0 (or its rows are understood and accepted), run:
-- alter table public.parkle2_analytics
--   validate constraint parkle2_analytics_booster_check;

-- 1c. Pace check (audit fix 3): the old rule (moves <= sec*4 when
-- sec > 0) is breakable by ordinary fast wins — 21 taps in 5 seconds
-- on an easy level — and every rejection poisoned the device's whole
-- queue. Scoped replacement, not a deletion: the guard now applies
-- ONLY to the events whose moves are real tap counts (win, dead_end,
-- first_clear, restart), with a ceiling of 40 taps/second plus 60 of
-- slack — roughly ten times the fastest plausible human burst, so
-- legitimate play cannot trip it while absurd rows still fail.
-- bonus_claim is deliberately exempt: its "moves" is a stop position
-- scaled x1000 and its "sec" is milliseconds, so the old rule could
-- reject a perfect center tap (moves ~1000, sec ~58). The new check
-- is strictly looser than the old one for every row shape, so all
-- existing rows validate and no NOT VALID is needed.
alter table public.parkle2_analytics
  drop constraint if exists parkle2_analytics_pace_check;
alter table public.parkle2_analytics
  add constraint parkle2_analytics_pace_check
  check (event not in ('win','dead_end','first_clear','restart')
         or sec = 0
         or moves <= sec * 40 + 60);

-- 1d. Reader order (audit fix 7): parkle2_ana_read returns NEWEST
-- first, so when the client's 40-page x 1000-row cap is ever hit it
-- drops the OLDEST rows instead of silently freezing every tile in
-- the past. The client aggregates are order-insensitive (sums, maxes,
-- and — after the client half of this fix — day-keyed balance and
-- created_at-keyed name picks), so reversing the page order changes
-- no totals. Definition identical to the live owner-gate RPC except
-- the ORDER BY direction.
create or replace function public.parkle2_ana_read(
  p_pid    text,
  p_limit  int default 1000,
  p_offset int default 0
)
returns table (
  level     int,
  event     text,
  booster   text,
  moves     bigint,
  sec       bigint,
  count     bigint,
  amount    bigint,
  pid       text,
  pname     text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if p_pid is null or not exists (
    select 1 from public.parkle2_owners o where o.pid = p_pid
  ) then
    raise exception 'owner sign-in required'
      using errcode = '42501';
  end if;
  return query
    select a.level,
           a.event,
           a.booster,
           a.moves::bigint,
           a.sec::bigint,
           a.count::bigint,
           a.amount,
           a.pid,
           a.pname,
           a.created_at
    from public.parkle2_analytics a
    order by a.created_at desc, a.id desc
    limit greatest(1, least(coalesce(p_limit, 1000), 1000))
    offset greatest(0, coalesce(p_offset, 0));
end $$;
revoke all on function public.parkle2_ana_read(text, int, int) from public;
grant execute on function public.parkle2_ana_read(text, int, int)
  to anon, authenticated;

-- =====================================================================
-- PART 2 — PROBES (after PART 1; expect the noted outcomes, then
-- clean up). Probe rows use pid '00000000000000000000000000000000'
-- and event_id 'probe-pipes-1', so cleanup is one delete.
-- =====================================================================

-- P1: a legitimate fast win (100 taps in 2 s on level 1 — flatly
-- rejected by the old pace rule at 100 > 8) must now LAND.
insert into public.parkle2_analytics
  (level, event, booster, moves, sec, count, amount, pid, pname, event_id)
values
  (1, 'win', null, 100, 2, 1, 0,
   '00000000000000000000000000000000', null, 'probe-pipes-1');

-- P2: the same event_id again must be ABSORBED, not stored twice.
-- (The client gets this from PostgREST ignore-duplicates; here the
-- unique index itself is what is being proven.)
do $$
begin
  insert into public.parkle2_analytics
    (level, event, booster, moves, sec, count, amount, pid, pname, event_id)
  values
    (1, 'win', null, 100, 2, 1, 0,
     '00000000000000000000000000000000', null, 'probe-pipes-1');
  raise exception 'P2 FAILED: duplicate event_id was stored';
exception when unique_violation then
  raise notice 'P2 ok: duplicate event_id rejected by the unique index';
end $$;
select count(*) as probe_rows_should_be_1
  from public.parkle2_analytics
 where event_id = 'probe-pipes-1';

-- P3: an absurd row (100,000 taps in 1 s) must still FAIL the pace
-- check — the guard was scoped, not deleted.
do $$
begin
  insert into public.parkle2_analytics
    (level, event, booster, moves, sec, count, amount, pid, pname, event_id)
  values
    (1, 'win', null, 100000, 1, 1, 0,
     '00000000000000000000000000000000', null, 'probe-pipes-2');
  raise exception 'P3 FAILED: absurd row was stored';
exception when check_violation then
  raise notice 'P3 ok: absurd row rejected by the pace check';
end $$;

-- P4: a booster-combo win label with '+' must now LAND under the
-- normalized charset (this is the Record A poison class, if live).
insert into public.parkle2_analytics
  (level, event, booster, moves, sec, count, amount, pid, pname, event_id)
values
  (1, 'win', 'lift+spot', 12, 30, 1, 0,
   '00000000000000000000000000000000', null, 'probe-pipes-3');

-- Cleanup: remove every probe row.
delete from public.parkle2_analytics
 where pid = '00000000000000000000000000000000'
   and event_id like 'probe-pipes-%';
select count(*) as probe_rows_remaining_should_be_0
  from public.parkle2_analytics
 where event_id like 'probe-pipes-%';
