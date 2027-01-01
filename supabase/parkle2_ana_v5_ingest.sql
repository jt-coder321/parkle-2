-- Parkle 2 analytics ingestion, v5 phase A (additive). Jan 1, 2027.
--
-- Adds a protected ingestion RPC, parkle2_ana_ingest(p_batch, p_rows), plus its
-- rate-limit, dedup and kill-switch tables. Nothing existing is changed or
-- dropped: the old direct table insert keeps working until phase B
-- (parkle2_ana_v5_lockdown.sql) revokes it, so old clients keep reporting
-- during the rollout. Frames (v4) objects are read, never modified.
--
-- Identity: the caller must hold a live Supabase session (auth.uid() plus a
-- session row, parkle2_v4_session_live). A row's pid is kept only when the
-- existing v4 binding model says this session owns it (parkle2_v4_bound); any
-- other pid is dropped and the row is stored anonymously. pname is never taken
-- from the client: it is looked up from parkle2_leaders for a bound pid.
-- Analytics never creates, changes, recovers or transfers ownership.
--
-- Limits (per auth uid, fixed windows, serialized by a row lock on the
-- caller's rate row so parallel calls cannot overshoot):
--   6 requests / minute, 30 requests / 10 minutes
--   200 rows / 10 minutes (under the 300 rows / 10 min per-pid guard
--   trigger), 400 rows / hour, 2000 rows / day, 5000 events (sum of count) / hour
--   50 rows and 5000 events per request, 32 KB per request body,
--   count <= 1000 per row; integers must be plain digits (no 1.0, no -1)
-- Production Dec 19 - Jan 1 peak for one player: 77 rows / 10 min,
-- 119 rows / hour, 415 rows / day, 500 events / hour, 50 rows per request.
-- Capacity breaker: 50000 accepted rows per UTC day across all players
-- (about 45x the busiest day so far; 25 CAPTCHA-verified accounts at their
-- daily cap), configurable in parkle2_ana_cfg. Analytics is off whenever the
-- v4 backup service is paused (parkle2_v4_release), so no row is stored
-- without its owner check.

begin;

create table if not exists public.parkle2_ana_cfg(
  id boolean primary key default true check (id),
  enabled boolean not null default true,
  global_day_rows integer not null default 50000 check (global_day_rows > 0),
  updated_at timestamptz not null default now()
);
insert into public.parkle2_ana_cfg(id) values (true) on conflict (id) do nothing;

create table if not exists public.parkle2_ana_batches(
  uid uuid not null,
  batch_id uuid not null,
  rows_in integer not null,
  rows_ok integer not null,
  created_at timestamptz not null default now(),
  primary key (uid, batch_id)
);
create index if not exists parkle2_ana_batches_created on public.parkle2_ana_batches(created_at);

create table if not exists public.parkle2_ana_rate(
  uid uuid primary key,
  m_start timestamptz not null default now(), m_req integer not null default 0,
  w_start timestamptz not null default now(), w_req integer not null default 0, w_rows integer not null default 0,
  h_start timestamptz not null default now(), h_rows integer not null default 0, h_events bigint not null default 0,
  d_start timestamptz not null default now(), d_rows integer not null default 0,
  rejected bigint not null default 0,
  last_at timestamptz not null default now()
);
create index if not exists parkle2_ana_rate_last on public.parkle2_ana_rate(last_at);

create table if not exists public.parkle2_ana_daily(
  day date primary key,
  requests integer not null default 0,
  accepted_rows integer not null default 0,
  dropped_rows integer not null default 0,
  duplicates integer not null default 0,
  rate_limited integer not null default 0,
  invalid integer not null default 0,
  unbound_pid integer not null default 0
);

-- The per-pid guard trigger counts recent rows per pid; give it an index.
create index if not exists parkle2_analytics_pid_created on public.parkle2_analytics(pid, created_at) where pid is not null;

alter table public.parkle2_ana_cfg enable row level security;
alter table public.parkle2_ana_batches enable row level security;
alter table public.parkle2_ana_rate enable row level security;
alter table public.parkle2_ana_daily enable row level security;
revoke all on public.parkle2_ana_cfg, public.parkle2_ana_batches, public.parkle2_ana_rate, public.parkle2_ana_daily from public, anon, authenticated;

-- One row check. Returns null when the row is acceptable, else a short reason.
create or replace function public.parkle2_ana_row_reason(r jsonb)
returns text language plpgsql stable set search_path = '' as $$
declare
  ev text; b text; v text; k text; lvl numeric; mv numeric; sc numeric; ct numeric; am numeric; cap numeric;
begin
  if jsonb_typeof(r) is distinct from 'object' then return 'shape'; end if;
  for k in select jsonb_object_keys(r) loop
    if k not in ('level','event','booster','version','moves','sec','amount','count','pid','pname') then return 'field'; end if;
  end loop;
  if jsonb_typeof(r->'event') is distinct from 'string' then return 'event'; end if;
  ev := r->>'event';
  if ev not in ('start','win','dead_end','restart','booster','first_clear','rescue','unlock','restore','session','settings',
                'shop_open','shop_view','spin','bonus_offer','bonus_claim','relief_offer','relief_take','coin_earn','coin_spend','error') then
    return 'event';
  end if;
  -- numbers: integral, in range (absent moves/sec/amount/count take defaults)
  if jsonb_typeof(r->'level') is distinct from 'number' or (r->>'level') !~ '^[0-9]{1,12}$' then return 'level'; end if;
  lvl := (r->>'level')::numeric;
  if lvl > 1000 then return 'level'; end if;
  if r ? 'moves' and jsonb_typeof(r->'moves') <> 'null' then
    if jsonb_typeof(r->'moves') <> 'number' or (r->>'moves') !~ '^[0-9]{1,12}$' then return 'moves'; end if;
    mv := (r->>'moves')::numeric; if mv < 0 or mv > 10000 then return 'moves'; end if;
  end if;
  if r ? 'sec' and jsonb_typeof(r->'sec') <> 'null' then
    if jsonb_typeof(r->'sec') <> 'number' or (r->>'sec') !~ '^[0-9]{1,12}$' then return 'sec'; end if;
    sc := (r->>'sec')::numeric; if sc < 0 or sc > 86400 then return 'sec'; end if;
  end if;
  if r ? 'count' and jsonb_typeof(r->'count') <> 'null' then
    if jsonb_typeof(r->'count') <> 'number' or (r->>'count') !~ '^[0-9]{1,12}$' then return 'count'; end if;
    ct := (r->>'count')::numeric; if ct < 1 or ct > 1000 then return 'count'; end if;
  end if;
  if r ? 'amount' and jsonb_typeof(r->'amount') <> 'null' then
    if jsonb_typeof(r->'amount') <> 'number' or (r->>'amount') !~ '^[0-9]{1,12}$' then return 'amount'; end if;
    am := (r->>'amount')::numeric;
    cap := case ev when 'coin_earn' then 5000 when 'coin_spend' then 20000 when 'spin' then 1000 when 'session' then 1000000 else 100000 end;
    if am > cap then return 'amount'; end if;
  end if;
  -- version: short dotted number
  if r ? 'version' and jsonb_typeof(r->'version') <> 'null' then
    if jsonb_typeof(r->'version') <> 'string' then return 'version'; end if;
    v := r->>'version'; if length(v) > 16 or v !~ '^[0-9]{1,3}(\.[0-9]{1,3}){0,3}$' then return 'version'; end if;
  end if;
  -- pid / pname: types only (ownership is decided by the caller, pname is ignored)
  if r ? 'pid' and jsonb_typeof(r->'pid') <> 'null' and (jsonb_typeof(r->'pid') <> 'string' or length(r->>'pid') > 64) then return 'pid'; end if;
  if r ? 'pname' and jsonb_typeof(r->'pname') <> 'null' and (jsonb_typeof(r->'pname') <> 'string' or length(r->>'pname') > 64) then return 'pname'; end if;
  -- booster: per-event allowlist
  if r ? 'booster' and jsonb_typeof(r->'booster') <> 'null' then
    if jsonb_typeof(r->'booster') <> 'string' then return 'booster'; end if;
    b := r->>'booster';
    if b !~ '^[a-z0-9_+:-]{1,40}$' then return 'booster'; end if;
    if ev in ('start','restart','rescue','unlock','bonus_offer','relief_offer') then return 'booster'; end if;
    if ev in ('win','dead_end','first_clear') and b !~ '^[a-z]{2,12}(\+[a-z]{2,12}){0,7}$' then return 'booster'; end if;
    if ev = 'booster' and b !~ '^[a-z]{2,12}$' then return 'booster'; end if;
    if ev = 'coin_earn' and b !~ '^[a-z_]{2,24}$' then return 'booster'; end if;
    if ev = 'coin_spend' and b !~ '^((boost|flair|shop):[a-z0-9_:-]{1,34}|[a-z_]{2,24})$' then return 'booster'; end if;
    if ev = 'settings' and b !~ '^[a-z0-9_]{1,12}$' then return 'booster'; end if;
    if ev = 'shop_open' and b !~ '^[a-z]{2,12}$' then return 'booster'; end if;
    if ev = 'shop_view' and b !~ '^(f?cat:)?[a-z]{2,12}$' then return 'booster'; end if;
    if ev = 'session' then
      if b !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then return 'booster'; end if;
      if not pg_catalog.pg_input_is_valid(b, 'date') then return 'booster'; end if;
      if b::date < date '2026-06-01' or b::date > (now() at time zone 'utc')::date + 2 then return 'booster'; end if;
    end if;
    if ev = 'spin' and b !~ '^s[0-9]{1,3}:seg[0-9]{1,2}$' then return 'booster'; end if;
    if ev = 'bonus_claim' and b !~ '^x[0-9]{1,2}$' then return 'booster'; end if;
    if ev = 'relief_take' and b not in ('bay','scenic','hint','dismiss') then return 'booster'; end if;
    if ev = 'error' and b !~ '^(js|promise|crash):[a-z0-9_-]{1,32}$' then return 'booster'; end if;
    if ev = 'restore' and b <> 'restore' then return 'booster'; end if;
  elsif ev = 'session' then
    return 'booster';
  end if;
  return null;
end $$;
revoke all on function public.parkle2_ana_row_reason(jsonb) from public, anon, authenticated;

create or replace function public.parkle2_ana_ingest(p_batch text, p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  cfg public.parkle2_ana_cfg%rowtype;
  rt public.parkle2_ana_rate%rowtype;
  t timestamptz := clock_timestamp();
  today date := (clock_timestamp() at time zone 'utc')::date;
  bid uuid; n int; good jsonb := '[]'::jsonb; r jsonb; reason text; nrej int := 0; nunb int := 0;
  events bigint := 0; ok_pids text[] := '{}'; bad_pids text[] := '{}'; pid text; used int; gday int;
  res jsonb; k_rate int := 0; k_inv int := 0; k_dup int := 0; k_rows int := 0; k_acc int := 0;
begin
  if me is null or not public.parkle2_v4_session_live() then
    raise exception 'session required' using errcode = '42501';
  end if;
  select * into cfg from public.parkle2_ana_cfg where id;
  if not found or not cfg.enabled or not exists (select 1 from public.parkle2_v4_release where enabled) then
    return jsonb_build_object('ok', false, 'code', 'disabled', 'retry_after', 3600);
  end if;

  -- per-user counters, one locked row per caller: a second parallel call from
  -- the same account is turned away at once instead of waiting on the lock
  insert into public.parkle2_ana_rate(uid) values (me) on conflict (uid) do nothing;
  begin
    select * into rt from public.parkle2_ana_rate where uid = me for update nowait;
  exception when lock_not_available then
    return jsonb_build_object('ok', false, 'code', 'rate', 'retry_after', 5);
  end;
  if rt.uid is null then -- pruned by another call in between: ask for a retry, never skip the limits
    return jsonb_build_object('ok', false, 'code', 'rate', 'retry_after', 5);
  end if;
  if rt.m_start <= t - interval '1 minute' then rt.m_start := t; rt.m_req := 0; end if;
  if rt.w_start <= t - interval '10 minutes' then rt.w_start := t; rt.w_req := 0; rt.w_rows := 0; end if;
  if rt.h_start <= t - interval '1 hour' then rt.h_start := t; rt.h_rows := 0; rt.h_events := 0; end if;
  if rt.d_start <= t - interval '1 day' then rt.d_start := t; rt.d_rows := 0; end if;
  rt.m_req := rt.m_req + 1; rt.w_req := rt.w_req + 1; rt.last_at := t;
  -- the request counts as made from here on, whatever happens next
  update public.parkle2_ana_rate set m_start=rt.m_start, m_req=rt.m_req, w_start=rt.w_start, w_req=rt.w_req, w_rows=rt.w_rows,
    h_start=rt.h_start, h_rows=rt.h_rows, h_events=rt.h_events, d_start=rt.d_start, d_rows=rt.d_rows, last_at=t where uid = me;

  <<work>>
  begin
    if rt.m_req > 6 or rt.w_req > 30 then
      k_rate := 1;
      res := jsonb_build_object('ok', false, 'code', 'rate', 'retry_after',
        greatest(5, ceil(extract(epoch from case when rt.m_req > 6 and rt.w_req <= 30 then rt.m_start + interval '1 minute' - t else rt.w_start + interval '10 minutes' - t end))::int));
      exit work;
    end if;

    -- structure: bounded before any per-row work
    if p_batch is null or length(p_batch) <> 36 or not pg_catalog.pg_input_is_valid(p_batch, 'uuid')
       or p_rows is null or jsonb_typeof(p_rows) <> 'array' then
      k_inv := 1; res := jsonb_build_object('ok', false, 'code', 'invalid', 'reason', 'shape'); exit work;
    end if;
    n := jsonb_array_length(p_rows);
    if n < 1 or n > 50 then
      k_inv := 1; res := jsonb_build_object('ok', false, 'code', 'invalid', 'reason', 'size'); exit work;
    end if;
    if pg_catalog.octet_length(p_rows::text) > 32768 then
      k_inv := 1; res := jsonb_build_object('ok', false, 'code', 'invalid', 'reason', 'shape'); exit work;
    end if;
    bid := p_batch::uuid;

    -- a batch this account already delivered is acknowledged, never stored twice
    if exists (select 1 from public.parkle2_ana_batches where uid = me and batch_id = bid) then
      k_dup := 1; res := jsonb_build_object('ok', true, 'dup', true, 'accepted', 0); exit work;
    end if;

    -- rows: validate each, attribute pid only through a verified binding
    for r in select value from jsonb_array_elements(p_rows) loop
      reason := public.parkle2_ana_row_reason(r);
      if reason is not null then nrej := nrej + 1; continue; end if;
      pid := case when jsonb_typeof(r->'pid') = 'string' then r->>'pid' end;
      if pid is not null then
        if pid = any(ok_pids) then null;
        elsif pid = any(bad_pids) or pid !~ '^[0-9a-f]{32}$' or not public.parkle2_v4_bound(pid) then
          if not pid = any(bad_pids) then bad_pids := bad_pids || pid; end if; pid := null; nunb := nunb + 1;
        else ok_pids := ok_pids || pid;
        end if;
      end if;
      good := good || jsonb_build_array(jsonb_build_object(
        'level', (r->>'level')::int, 'event', r->>'event',
        'booster', case when jsonb_typeof(r->'booster') = 'string' then r->>'booster' end,
        'version', case when jsonb_typeof(r->'version') = 'string' then r->>'version' end,
        'moves', coalesce((case when jsonb_typeof(r->'moves') = 'number' then r->>'moves' end)::int, 0),
        'sec', coalesce((case when jsonb_typeof(r->'sec') = 'number' then r->>'sec' end)::int, 0),
        'count', coalesce((case when jsonb_typeof(r->'count') = 'number' then r->>'count' end)::int, 1),
        'amount', (case when jsonb_typeof(r->'amount') = 'number' then r->>'amount' end)::bigint,
        'pid', pid));
      events := events + coalesce((case when jsonb_typeof(r->'count') = 'number' then r->>'count' end)::int, 1);
    end loop;
    used := jsonb_array_length(good);
    if events > 5000 then
      k_inv := 1; res := jsonb_build_object('ok', false, 'code', 'invalid', 'reason', 'events'); exit work;
    end if;

    -- row and event budgets for this account, then the project capacity breaker
    if rt.w_rows + used > 200 or rt.h_rows + used > 400 or rt.d_rows + used > 2000 or rt.h_events + events > 5000 then
      k_rate := 1;
      res := jsonb_build_object('ok', false, 'code', 'rate', 'retry_after',
        greatest(30, ceil(extract(epoch from case
          when rt.d_rows + used > 2000 then rt.d_start + interval '1 day' - t
          when rt.h_rows + used > 400 or rt.h_events + events > 5000 then rt.h_start + interval '1 hour' - t
          else rt.w_start + interval '10 minutes' - t end))::int));
      exit work;
    end if;
    select accepted_rows into gday from public.parkle2_ana_daily where day = today;
    if coalesce(gday, 0) + used > cfg.global_day_rows then
      k_rate := 1;
      res := jsonb_build_object('ok', false, 'code', 'rate', 'retry_after',
        ceil(extract(epoch from ((today + 1)::timestamp at time zone 'utc') - t))::int + 60 + floor(random() * 600)::int);
      exit work;
    end if;

    -- store rows and the batch marker together: both land or neither does
    begin
      insert into public.parkle2_ana_batches(uid, batch_id, rows_in, rows_ok) values (me, bid, n, used);
      if used > 0 then
        insert into public.parkle2_analytics(level, event, booster, version, moves, sec, count, amount, pid, pname)
        select (x->>'level')::int, x->>'event', x->>'booster', x->>'version', (x->>'moves')::int, (x->>'sec')::int,
               (x->>'count')::int, (x->>'amount')::bigint, x->>'pid',
               case when x->>'pid' is not null then (select left(l.name, 64) from public.parkle2_leaders l where l.pid = x->>'pid' limit 1) end
        from jsonb_array_elements(good) x;
      end if;
    exception
      when unique_violation then
        k_dup := 1; res := jsonb_build_object('ok', true, 'dup', true, 'accepted', 0); exit work;
      when check_violation then
        -- a table constraint refused a row: this batch can never be stored
        k_inv := 1; res := jsonb_build_object('ok', false, 'code', 'invalid', 'reason', 'constraint'); exit work;
      when raise_exception then
        -- the existing per-pid guard refused a burst; nothing was stored, try later
        k_rate := 1; res := jsonb_build_object('ok', false, 'code', 'rate', 'retry_after', 600); exit work;
    end;
    k_rows := used; k_acc := 1;
    update public.parkle2_ana_rate set w_rows = rt.w_rows + used, h_rows = rt.h_rows + used, h_events = rt.h_events + events,
      d_rows = rt.d_rows + used where uid = me;
    res := jsonb_build_object('ok', true, 'accepted', used, 'dropped', nrej);
  exception when others then
    -- anything unexpected: nothing from this block is kept, the request stays counted
    k_rate := 1; k_acc := 0; k_rows := 0;
    res := jsonb_build_object('ok', false, 'code', 'rate', 'retry_after', 600);
  end;

  if k_rate + k_inv > 0 or (k_acc = 1 and nrej > 0) then
    update public.parkle2_ana_rate set rejected = rejected + 1 where uid = me;
  end if;
  -- bounded metadata: this caller's old markers, plus a few abandoned ones project-wide
  if k_acc = 1 then
    delete from public.parkle2_ana_batches where uid = me and created_at < t - interval '30 days';
    delete from public.parkle2_ana_batches where ctid = any(array(
      select ctid from public.parkle2_ana_batches where created_at < t - interval '30 days' limit 100));
    delete from public.parkle2_ana_rate where ctid = any(array(
      select ctid from public.parkle2_ana_rate where last_at < t - interval '2 days' and uid <> me limit 100));
  end if;
  -- monitoring counters last, so the shared daily row is held only briefly
  insert into public.parkle2_ana_daily as d(day, requests, accepted_rows, dropped_rows, duplicates, rate_limited, invalid, unbound_pid)
    values (today, 1, k_rows, case when k_acc = 1 then nrej else 0 end, k_dup, k_rate, k_inv, case when k_acc = 1 then nunb else 0 end)
    on conflict (day) do update set requests = d.requests + 1, accepted_rows = d.accepted_rows + excluded.accepted_rows,
      dropped_rows = d.dropped_rows + excluded.dropped_rows, duplicates = d.duplicates + excluded.duplicates,
      rate_limited = d.rate_limited + excluded.rate_limited, invalid = d.invalid + excluded.invalid,
      unbound_pid = d.unbound_pid + excluded.unbound_pid;
  return res;
end $$;
revoke all on function public.parkle2_ana_ingest(text, jsonb) from public, anon;
grant execute on function public.parkle2_ana_ingest(text, jsonb) to authenticated;

-- Owner-only health numbers for monitoring (same gate as parkle2_ana_read).
create or replace function public.parkle2_ana_health(p_days integer default 14)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.parkle2_v4_session_live() or not exists (select 1 from public.parkle2_v4_admin_sessions where uid = auth.uid()) then
    raise exception 'owner sign-in required' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'days', (select coalesce(jsonb_agg(to_jsonb(d) order by d.day desc), '[]'::jsonb) from public.parkle2_ana_daily d
             where d.day > (now() at time zone 'utc')::date - greatest(1, least(coalesce(p_days, 14), 90))),
    'raw_rows', (select count(*) from public.parkle2_analytics),
    'raw_bytes', pg_catalog.pg_total_relation_size('public.parkle2_analytics'::regclass),
    'batch_markers', (select count(*) from public.parkle2_ana_batches),
    'rate_rows', (select count(*) from public.parkle2_ana_rate),
    'top_rejected', (select coalesce(jsonb_agg(jsonb_build_object('rejected', x.rejected, 'last_at', x.last_at)), '[]'::jsonb)
                     from (select rejected, last_at from public.parkle2_ana_rate where rejected > 0 order by rejected desc limit 5) x),
    'enabled', (select enabled from public.parkle2_ana_cfg where id));
end $$;
revoke all on function public.parkle2_ana_health(integer) from public, anon;
grant execute on function public.parkle2_ana_health(integer) to authenticated;

commit;
