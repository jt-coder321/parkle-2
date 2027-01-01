-- Parkle 2 analytics ingestion hardening (forward migration).
--
-- Replaces direct client INSERTs into public.parkle2_analytics with a single
-- authenticated, validating, rate-limited, idempotent RPC:
--   public.parkle2_ana_ingest(p_batch_id text, p_rows jsonb) returns jsonb
--
-- This file is ADDITIVE and safe to apply before the client rollout: it does
-- not change any existing table, policy, grant, function or trigger. The
-- direct-insert revoke ships separately in parkle2_analytics_revoke.sql and
-- is applied LAST, after the updated client is live (see the deployment plan
-- in docs/analytics-hardening/REPORT.md).
--
-- Idempotent: safe to re-run.

begin;

-- ---------------------------------------------------------------------------
-- Dedupe ledger: one row per accepted (uid, batch_id). A retried submission
-- (lost response, app restart, concurrent duplicate) finds its batch here and
-- inserts nothing. Retention is bounded by parkle2_ana_meta_cleanup().
-- ---------------------------------------------------------------------------
create table if not exists public.parkle2_ana_batches (
  uid         uuid not null,
  batch_id    text not null,
  rows        integer not null default 0,
  events      bigint  not null default 0,
  accepted_at timestamptz not null default now(),
  primary key (uid, batch_id)
);
alter table public.parkle2_ana_batches enable row level security;
-- No policies on purpose: only the SECURITY DEFINER ingestion function and
-- the table owner can touch this table.

-- ---------------------------------------------------------------------------
-- Per-user rate counters: one row per (uid, UTC day) plus a minute bucket
-- for bursts. Updated by a single atomic conditional upsert inside the
-- ingestion function, so parallel requests cannot slip past the limits.
-- ---------------------------------------------------------------------------
create table if not exists public.parkle2_ana_rate (
  uid        uuid not null,
  day        date not null,
  req        integer not null default 0,
  rows       integer not null default 0,
  events     bigint  not null default 0,
  min_bucket timestamptz not null,
  min_req    integer not null default 0,
  primary key (uid, day)
);
alter table public.parkle2_ana_rate enable row level security;
-- No policies on purpose (definer/owner access only).

-- Dashboard reads page the table by created_at; give them an index before
-- the table grows. (The only pre-existing index is the primary key.)
create index if not exists parkle2_analytics_created_idx
  on public.parkle2_analytics (created_at, id);

-- ---------------------------------------------------------------------------
-- Row validator/normalizer. Returns the normalized row as jsonb, or NULL
-- when the row is not a legitimate game analytics row. The allowlist mirrors
-- the game's actual event producers (anaQueue/anaEco call sites) and the
-- per-event amount ceilings already enforced by the parkle2_analytics_guard
-- trigger, so an accepted row can never trip that trigger.
-- Internal helper: not executable by client roles.
-- ---------------------------------------------------------------------------
create or replace function public.parkle2_ana_row(p_row jsonb)
returns jsonb
language plpgsql
stable
set search_path to 'public'
as $function$
declare
  ev text; b text; ver text;
  lv bigint; mv bigint; sc bigint; ct bigint; amt bigint;
begin
  if p_row is null or jsonb_typeof(p_row) <> 'object' then return null; end if;
  if exists (select 1 from jsonb_object_keys(p_row) k
             where k not in ('level','event','booster','version','moves','sec','count','amount','pid','pname'))
  then return null; end if;

  ev := p_row ->> 'event';
  if ev is null or ev not in (
    'start','win','dead_end','restart','booster','first_clear',
    'relief_offer','relief_take','rescue','unlock',
    'shop_open','shop_view','settings','restore',
    'bonus_offer','bonus_claim','spin','error','session',
    'coin_earn','coin_spend'
  ) then return null; end if;

  -- Integer fields: must be JSON numbers, integral, in range. The client
  -- always sends all of them; anything else is not a game row. Range and
  -- integrality are checked on numeric first so an extreme JSON number
  -- (1e100) is rejected instead of raising on a bigint cast.
  if jsonb_typeof(p_row -> 'level') is distinct from 'number'
     or jsonb_typeof(p_row -> 'moves') is distinct from 'number'
     or jsonb_typeof(p_row -> 'sec')   is distinct from 'number'
     or jsonb_typeof(p_row -> 'count') is distinct from 'number'
  then return null; end if;
  if (p_row ->> 'level')::numeric <> floor((p_row ->> 'level')::numeric)
     or (p_row ->> 'moves')::numeric <> floor((p_row ->> 'moves')::numeric)
     or (p_row ->> 'sec')::numeric   <> floor((p_row ->> 'sec')::numeric)
     or (p_row ->> 'count')::numeric <> floor((p_row ->> 'count')::numeric)
  then return null; end if;  -- fractional values are not game rows
  if (p_row ->> 'level')::numeric < 0 or (p_row ->> 'level')::numeric > 10000 then return null; end if;  -- levels 1..1000; session rows sum wins
  if (p_row ->> 'moves')::numeric < 0 or (p_row ->> 'moves')::numeric > 100000 then return null; end if;
  if (p_row ->> 'sec')::numeric   < 0 or (p_row ->> 'sec')::numeric   > 604800 then return null; end if;  -- folded session seconds, 7-day ceiling
  if (p_row ->> 'count')::numeric < 1 or (p_row ->> 'count')::numeric > 1000  then return null; end if;  -- client queue caps a fold at 500
  lv := (p_row ->> 'level')::bigint;
  mv := (p_row ->> 'moves')::bigint;
  sc := (p_row ->> 'sec')::bigint;
  ct := (p_row ->> 'count')::bigint;

  ver := p_row ->> 'version';
  if ver is null or length(ver) > 12 or ver !~ '^[0-9]+\.[0-9]+(\.[0-9]+)?$' then return null; end if;

  b := p_row ->> 'booster';
  if b is not null and length(b) > 64 then return null; end if;
  if b in ('__proto__', 'constructor', 'prototype') then return null; end if;
  case ev
    when 'booster' then
      if b is null or b not in ('lift','spot','pull','mix') then return null; end if;
    when 'win','dead_end','first_clear' then
      -- booster combo actually used on the run, '+'-joined booster keys
      if b is not null and b !~ '^(lift|spot|pull|mix|rescue)(\+(lift|spot|pull|mix|rescue)){0,4}$' then return null; end if;
    when 'coin_earn' then
      -- economy source key (win_base, momentum, redeem, loop rewards, ...)
      if b is null or b !~ '^[a-z][a-z0-9_]{0,31}$' then return null; end if;
    when 'coin_spend' then
      if b is null or b !~ '^(boost:(lift|spot|pull|mix)|spot_unlock|spot_continue|rescue|shop:[a-z0-9:_-]{1,44}|flair:(badge|color|border|banner):[a-z0-9_-]{1,32})$' then return null; end if;
    when 'session' then
      if b is null or b !~ '^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' then return null; end if;
    when 'error' then
      if b is null or b !~ '^[a-z0-9_+:-]{1,40}$' then return null; end if;
    when 'spin' then
      if b is null or b !~ '^s[0-9]{1,3}:seg[0-9]{1,2}$' then return null; end if;
    when 'bonus_claim' then
      if b is null or b !~ '^x[0-9]{1,4}$' then return null; end if;
    when 'relief_take' then
      if b is null or b not in ('scenic','dismiss','bay','hint') then return null; end if;
    when 'restore' then
      if b is distinct from 'restore' then return null; end if;
    when 'shop_open','shop_view' then
      if b is null or b !~ '^[a-z0-9:_-]{1,40}$' then return null; end if;
    when 'settings' then
      if b is null or b !~ '^[a-z0-9_-]{1,32}$' then return null; end if;
    else
      -- start, restart, rescue, unlock, relief_offer, bonus_offer: no booster
      if b is not null then return null; end if;
  end case;

  -- Amount: only economy/session events carry one. Ceilings identical to
  -- the parkle2_analytics_guard trigger so accepted rows never trip it.
  if jsonb_typeof(p_row -> 'amount') = 'number' then
    -- Both bounds are checked on numeric BEFORE the bigint cast, so an
    -- extreme value (1e100, -1e100) is rejected, never an exception.
    if (p_row ->> 'amount')::numeric <> floor((p_row ->> 'amount')::numeric)
       or (p_row ->> 'amount')::numeric < 0
       or (p_row ->> 'amount')::numeric > 1000000 then return null; end if;
    amt := (p_row ->> 'amount')::bigint;
  elsif p_row -> 'amount' is null or jsonb_typeof(p_row -> 'amount') = 'null' then
    amt := null;
  else
    return null;
  end if;
  if amt is not null then
    if ev = 'coin_earn'  and amt > 5000    then return null; end if;
    if ev = 'coin_spend' and amt > 20000   then return null; end if;
    if ev = 'spin'       and amt > 1000    then return null; end if;
    if ev = 'session'    and amt > 1000000 then return null; end if;
    if ev in ('bonus_offer','bonus_claim') and amt > 100000 then return null; end if;
    if ev not in ('coin_earn','coin_spend','spin','session','bonus_offer','bonus_claim') and amt <> 0 then return null; end if;
  end if;

  return jsonb_build_object(
    'level', lv, 'event', ev, 'booster', b, 'version', ver,
    'moves', mv, 'sec', sc, 'count', ct,
    'amount', case when ev in ('coin_earn','coin_spend','spin','session','bonus_offer','bonus_claim') then amt else null end,
    'pid', case when (p_row ->> 'pid') ~ '^[0-9a-f]{32}$' then p_row ->> 'pid' else null end,
    'pname', null  -- display names are written ONLY by the ingest resolver, from the leaders row of a verified pid; the payload name is never carried through
  );
end
$function$;

revoke execute on function public.parkle2_ana_row(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Atomic per-user rate take. One conditional upsert: the request, its rows
-- and its folded event total are charged together, or not at all. Limits
-- (see REPORT.md for the measured basis):
--   15 requests/minute (burst), 400 requests/day,
--   2,500 rows/day, 10,000 folded events/day, per authenticated user.
-- ---------------------------------------------------------------------------
create or replace function public.parkle2_ana_rate_take(p_uid uuid, p_rows integer, p_events bigint)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  d  date := (now() at time zone 'utc')::date;
  mb timestamptz := date_trunc('minute', clock_timestamp());
  ok boolean;
begin
  insert into public.parkle2_ana_rate(uid, day, req, rows, events, min_bucket, min_req)
  values (p_uid, d, 1, p_rows, p_events, mb, 1)
  on conflict (uid, day) do update set
    req    = public.parkle2_ana_rate.req + 1,
    rows   = public.parkle2_ana_rate.rows + excluded.rows,
    events = public.parkle2_ana_rate.events + excluded.events,
    min_req = case when public.parkle2_ana_rate.min_bucket < mb then 1
                   else public.parkle2_ana_rate.min_req + 1 end,
    min_bucket = greatest(public.parkle2_ana_rate.min_bucket, mb)
  where public.parkle2_ana_rate.req < 400
    and public.parkle2_ana_rate.rows + excluded.rows <= 2500
    and public.parkle2_ana_rate.events + excluded.events <= 10000
    and (public.parkle2_ana_rate.min_bucket < mb
         or public.parkle2_ana_rate.min_req < 15)
  returning true into ok;
  return coalesce(ok, false);
end
$function$;

revoke execute on function public.parkle2_ana_rate_take(uuid, integer, bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- The ingestion endpoint. Authenticated sessions only; the caller's uid
-- comes from the verified session, never from the payload. A row's pid is
-- attached only when the v4 binding model proves this session owns that
-- player (parkle2_v4_bound); otherwise the row is stored without identity.
-- Display names come only from the leaderboard row for a verified pid
-- (no leaders row, no name) and are never taken from the payload. The
-- guard trigger's per-pid ceiling is mirrored as a pre-check so accepted
-- batches never trip it. Ingestion timestamps are server-side (column
-- default + the existing sanitize trigger).
-- ---------------------------------------------------------------------------
create or replace function public.parkle2_ana_ingest(p_batch_id text, p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_row jsonb; v_norm jsonb;
  v_accepted integer := 0; v_rejected integer := 0; v_events bigint := 0;
  v_norm_rows jsonb := '[]'::jsonb;
  v_pid text; v_name text;
  v_pids text[] := '{}'; v_ok boolean[] := '{}'; v_names text[] := '{}';
  v_ci integer; v_existing bigint; v_batch_n integer;
begin
  if v_uid is null or not public.parkle2_v4_session_live() then
    raise exception 'authenticated session required' using errcode = '42501';
  end if;
  if p_batch_id is null or p_batch_id !~ '^[A-Za-z0-9-]{8,64}$' then
    return jsonb_build_object('ok', false, 'reason', 'bad_batch_id');
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array'
     or jsonb_array_length(p_rows) < 1 or jsonb_array_length(p_rows) > 50
     or octet_length(p_rows::text) > 65536 then
    return jsonb_build_object('ok', false, 'reason', 'bad_batch');
  end if;

  -- Idempotent retry: this batch was already accepted for this user.
  if exists (select 1 from public.parkle2_ana_batches
             where uid = v_uid and batch_id = p_batch_id) then
    return jsonb_build_object('ok', true, 'duplicate', true, 'accepted', 0, 'rejected', 0);
  end if;

  -- Validate every row before anything is charged or written.
  for v_row in select * from jsonb_array_elements(p_rows) loop
    v_norm := public.parkle2_ana_row(v_row);
    if v_norm is null then
      v_rejected := v_rejected + 1;
    else
      v_norm_rows := v_norm_rows || v_norm;
      v_events := v_events + (v_norm ->> 'count')::bigint;
    end if;
  end loop;
  if v_events > 10000 then
    return jsonb_build_object('ok', false, 'reason', 'batch_events_too_large');
  end if;

  -- Resolve identity attribution once per distinct claimed pid: the pid
  -- is attached only when the v4 binding model proves this session owns
  -- it, and the display name comes from the leaderboard row for that pid
  -- (never from the payload; no leaders row means no name).
  for v_pid in select distinct r ->> 'pid' from jsonb_array_elements(v_norm_rows) r
               where r ->> 'pid' is not null loop
    v_pids := array_append(v_pids, v_pid);
    if public.parkle2_v4_bound(v_pid) then
      v_ok := array_append(v_ok, true);
      select name into v_name from public.parkle2_leaders
       where pid = v_pid order by updated_at desc limit 1;
      v_names := array_append(v_names, coalesce(v_name, ''));
    else
      v_ok := array_append(v_ok, false);
      v_names := array_append(v_names, '');
    end if;
  end loop;

  -- Rewrite the accepted rows with their resolved identity, and mirror
  -- the guard trigger's per-pid ceiling (300 rows per pid per 10 minutes)
  -- as a pre-check, so an accepted batch never trips that trigger: a
  -- batch that would cross it is refused as rate_limited before any
  -- write or charge.
  v_norm := '[]'::jsonb;
  for v_row in select * from jsonb_array_elements(v_norm_rows) loop
    v_pid := v_row ->> 'pid';
    if v_pid is not null then
      v_ci := array_position(v_pids, v_pid);
      if v_ok[v_ci] then
        v_row := jsonb_set(v_row, '{pname}',
                           case when v_names[v_ci] = '' then 'null'::jsonb
                                else to_jsonb(v_names[v_ci]) end);
      else
        v_row := (v_row - 'pid') || '{"pid": null, "pname": null}'::jsonb;
      end if;
    end if;
    v_norm := v_norm || v_row;
  end loop;
  v_norm_rows := v_norm;
  for v_ci in 1 .. coalesce(array_length(v_pids, 1), 0) loop
    if v_ok[v_ci] then
      select count(*) into v_batch_n from jsonb_array_elements(v_norm_rows) r
       where r ->> 'pid' = v_pids[v_ci];
      select count(*) into v_existing from public.parkle2_analytics
       where pid = v_pids[v_ci] and created_at > now() - interval '10 minutes';
      if v_existing + v_batch_n > 300 then
        return jsonb_build_object('ok', false, 'reason', 'rate_limited');
      end if;
    end if;
  end loop;

  -- Claim the batch id BEFORE charging: a concurrent duplicate loses
  -- here and pays nothing. The claim and the inserts are one transaction.
  insert into public.parkle2_ana_batches(uid, batch_id, rows, events)
  values (v_uid, p_batch_id, jsonb_array_length(v_norm_rows), v_events)
  on conflict (uid, batch_id) do nothing;
  if not found then
    return jsonb_build_object('ok', true, 'duplicate', true, 'accepted', 0, 'rejected', 0);
  end if;

  -- Atomic rate take for the accepted rows. On refusal the claim is
  -- released, so the client may retry the same batch later.
  if not public.parkle2_ana_rate_take(v_uid, jsonb_array_length(v_norm_rows), v_events) then
    delete from public.parkle2_ana_batches where uid = v_uid and batch_id = p_batch_id;
    return jsonb_build_object('ok', false, 'reason', 'rate_limited');
  end if;

  -- Insert the resolved rows. Ingestion timestamps are server-side
  -- (column default, reinforced by the existing sanitize trigger).
  for v_norm in select * from jsonb_array_elements(v_norm_rows) loop
    insert into public.parkle2_analytics(level, event, booster, version, moves, sec, count, amount, pid, pname)
    values ((v_norm ->> 'level')::integer, v_norm ->> 'event', v_norm ->> 'booster', v_norm ->> 'version',
            (v_norm ->> 'moves')::integer, (v_norm ->> 'sec')::integer, (v_norm ->> 'count')::integer,
            (v_norm ->> 'amount')::bigint, v_norm ->> 'pid', v_norm ->> 'pname');
    v_accepted := v_accepted + 1;
  end loop;

  return jsonb_build_object('ok', true, 'duplicate', false,
                            'accepted', v_accepted, 'rejected', v_rejected);
end
$function$;

revoke execute on function public.parkle2_ana_ingest(text, jsonb) from public, anon;
grant  execute on function public.parkle2_ana_ingest(text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Metadata cleanup. Created for the retention policy in REPORT.md but NOT
-- scheduled: no cron is installed by this migration. The owner runs it
-- manually (or approves scheduling it) as a separate decision.
-- ---------------------------------------------------------------------------
create or replace function public.parkle2_ana_meta_cleanup(p_batch_days integer default 30,
                                                           p_rate_days  integer default 8)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare b bigint; r bigint;
begin
  delete from public.parkle2_ana_batches
   where accepted_at < now() - make_interval(days => greatest(1, p_batch_days));
  get diagnostics b = row_count;
  delete from public.parkle2_ana_rate
   where day < (now() at time zone 'utc')::date - greatest(1, p_rate_days);
  get diagnostics r = row_count;
  return jsonb_build_object('batches_deleted', b, 'rate_rows_deleted', r);
end
$function$;

revoke execute on function public.parkle2_ana_meta_cleanup(integer, integer) from public, anon, authenticated;

commit;
