-- Parkle 2 player profiles (Dec 30, 2026). Review, then run ONCE in the
-- Supabase SQL editor, in this order:
--   PART 1: players table + touch/read RPCs (safe to paste as-is).
--   PART 2: the analytics 'error' event — DO NOT paste blind. Read the
--           live constraint definitions FIRST (step 1), then rewrite the
--           event CHECK with 'error' appended (step 2), then re-dump and
--           diff (step 3). The Dec 30 outage lesson: any vocabulary
--           change re-audits ALL live constraints, and ship verification
--           includes real writes through the live door.
-- Holds ONLY no-prompt environment/identity facts, one row per pid.
-- No save data, no progress, nothing a player can lose.

-- ============================ PART 1 ============================

create table if not exists public.parkle2_players (
  pid         text primary key,
  first_seen  timestamptz not null default now(),
  last_active timestamptz not null default now(),
  model       text,
  os          text,
  browser     text,
  app         boolean,
  lang        text,
  tz          text,
  src         text,
  ref_host    text,
  screen      text
);
alter table public.parkle2_players enable row level security;
revoke all on table public.parkle2_players from public, anon, authenticated;

-- Write door: tiny, validated, fire-and-forget from the client.
-- pid must be the game's 32-hex player key. Every text field is
-- length-capped by left(); src is an enum. first_seen, src and
-- ref_host are set ONLY on insert (first-touch attribution can
-- never be rewritten by a later touch). last_active always moves.
-- Env fields use coalesce so a browser that cannot read one API
-- never erases a value a previous browser did read.
create or replace function public.parkle2_player_touch(
  p_pid     text,
  p_model   text,
  p_os      text,
  p_browser text,
  p_app     boolean,
  p_lang    text,
  p_tz      text,
  p_src     text,
  p_ref_host text,
  p_screen  text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then
    raise exception 'bad pid' using errcode = '22023';
  end if;
  if p_src is not null
     and p_src not in ('direct','search','social','message','other') then
    raise exception 'bad src' using errcode = '22023';
  end if;
  insert into public.parkle2_players as pl
    (pid, first_seen, last_active, model, os, browser, app,
     lang, tz, src, ref_host, screen)
  values
    (p_pid, now(), now(),
     left(p_model, 64), left(p_os, 64), left(p_browser, 64), p_app,
     left(p_lang, 16), left(p_tz, 48), p_src, left(p_ref_host, 64),
     left(p_screen, 32))
  on conflict (pid) do update set
    last_active = now(),
    model   = coalesce(excluded.model,   pl.model),
    os      = coalesce(excluded.os,      pl.os),
    browser = coalesce(excluded.browser, pl.browser),
    app     = coalesce(excluded.app,     pl.app),
    lang    = coalesce(excluded.lang,    pl.lang),
    tz      = coalesce(excluded.tz,      pl.tz),
    screen  = coalesce(excluded.screen,  pl.screen);
  return true;
end $$;
revoke all on function public.parkle2_player_touch(text, text, text, text, boolean, text, text, text, text, text) from public;
grant execute on function public.parkle2_player_touch(text, text, text, text, boolean, text, text, text, text, text)
  to anon, authenticated;

-- Read door: owner-gated, cloned from parkle2_ana_read. p_pid here
-- carries the OWNER KEY (post Dec 30 separation), same as ana_read.
create or replace function public.parkle2_player_read(
  p_pid    text,
  p_limit  int default 1000,
  p_offset int default 0
)
returns table (
  pid         text,
  first_seen  timestamptz,
  last_active timestamptz,
  model       text,
  os          text,
  browser     text,
  app         boolean,
  lang        text,
  tz          text,
  src         text,
  ref_host    text,
  screen      text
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
    raise exception 'owner sign-in required' using errcode = '42501';
  end if;
  return query
    select pl.pid, pl.first_seen, pl.last_active, pl.model, pl.os,
           pl.browser, pl.app, pl.lang, pl.tz, pl.src, pl.ref_host,
           pl.screen
    from public.parkle2_players pl
    order by pl.last_active desc
    limit greatest(1, least(coalesce(p_limit, 1000), 1000))
    offset greatest(0, coalesce(p_offset, 0));
end $$;
revoke all on function public.parkle2_player_read(text, int, int) from public;
grant execute on function public.parkle2_player_read(text, int, int)
  to anon, authenticated;

-- PART 1 probes (run after pasting; use a throwaway 32-hex pid):
--   select public.parkle2_player_touch('11111111111111111111111111111111',
--     'SM-F966U', 'Android 15', 'Samsung Internet 27', true, 'en-US',
--     'America/Los_Angeles', 'search', 'google.com', '412x915@2.6 vp390x844');
--     -> true; the row exists with first_seen = last_active = now.
--   select public.parkle2_player_touch('xyz', null, null, null, null,
--     null, null, null, null, null);            -> error 'bad pid'
--   select public.parkle2_player_touch('11111111111111111111111111111111',
--     null, null, null, null, null, null, 'bogus', null, null);
--                                               -> error 'bad src'
--   second touch with a different src -> src/ref_host/first_seen
--     unchanged, last_active moved.
--   select * from public.parkle2_player_read('<owner key>');  -> the row
--   select * from public.parkle2_player_read('11111111111111111111111111111111');
--                                               -> error 42501
--   cleanup: delete from public.parkle2_players
--     where pid = '11111111111111111111111111111111';

-- ============================ PART 2 ============================
-- The 'error' event. NOT paste-ready: the live event-type CHECK's
-- exact name and 20-type list are read live in step 1, never assumed.

-- STEP 1 (read first, keep the output as the before-picture):
--   select conname, pg_get_constraintdef(oid) as def
--   from pg_constraint
--   where conrelid = 'public.parkle2_analytics'::regclass
--   order by conname;
--   (also save the trigger list:)
--   select tgname from pg_trigger
--   where tgrelid = 'public.parkle2_analytics'::regclass
--     and not tgisinternal;

-- STEP 2 (template — replace <NAME> and <LIVE_LIST> with step 1's
-- actual output; append ONLY 'error'):
--   alter table public.parkle2_analytics
--     drop constraint <NAME_FROM_STEP_1>;
--   alter table public.parkle2_analytics
--     add constraint <NAME_FROM_STEP_1>
--     check (event in (<LIVE_LIST_FROM_STEP_1>, 'error'));

-- STEP 3: re-run step 1 and diff — the ONLY difference anywhere
-- (event CHECK, booster charset CHECK, amount caps, pace cap, level
-- CHECK, pid/pname lengths) is the added 'error'.

-- PART 2 probes (after step 3, via REST with the shipped key or SQL):
--   one 'error' row, booster 'js:typeerror'      -> lands
--   one 'coin_spend' row, booster 'shop:deal'    -> still lands
--     (the Dec 30 regression shape)
--   one 'coin_spend' row, booster '<svg>'        -> still rejected
--   cleanup: delete the probe rows by pid + created_at window.
