-- Parkle 2 Flair banners: server side (Dec 30, 2026).
-- PREPARED ONLY — not applied. Apply + probe at ship time, together
-- with the banners build, exactly as the badge v2 SQL and the color
-- SQL shipped with their builds. Modeled line-for-line on the proven
-- pattern (~/workspace/parkle-preview/flair-badges/leaders-badge-v2.sql
-- and ~/workspace/parkle-preview/flair-colors/leaders-color.sql): the
-- live parkle2_submit stays completely untouched, and banners get
-- their OWN tiny function that can only ever write the banner column.
--
-- CORRECTION (Dec 30, 2026, 12:22 PM PT): the update matches on pid
-- ALONE. The original draft carried the badge v2 draft's
-- 'and id = auth.uid()' condition, which broke set_badge and set_color
-- live (a row's id is frozen to the first submitter's uid while client
-- sessions rotate, so updates matched zero rows silently). Both live
-- functions were corrected to pid-only matching on Dec 30; this draft
-- is corrected the same way before it ever ships. The sign-in check
-- (auth.uid() not null) stays.
--
-- Live facts this is built on (verified Dec 30, 2026):
-- - parkle2_leaders columns: id (auth uid), name, level, updated_at,
--   pid (32-hex player key), streak, week_levels, week_key, badge,
--   color. (banner is added in step 1 below.)
-- - parkle2_submit binds a pid to the uid that first submitted it and
--   updates that row by pid; it is NOT modified here.
-- - parkle2_set_banner does NOT exist live yet (checked Dec 30, 2026
--   via the public REST door: PGRST202, no such function), so this is
--   a fresh create, not a replacement.
-- - Allowlist cross-checked against the final banners design
--   (~/workspace/parkle-preview/flair-banners/banners.js, revisions
--   1-3): the 20 BANNERS keys + the COLLECTION key 'aurora'.
--   Badge keys (bus, crown, ...) and color keys (teal, ...) must be
--   REFUSED by this function; 'aurora' is banners' completion piece
--   (Prism Aurora, never sold, unlocks on owning all 20).

-- 1. Banner column.
alter table public.parkle2_leaders
  add column if not exists banner text;

-- 2. The banner setter.
create or replace function public.parkle2_set_banner(
  p_pid    text,
  p_banner text default null
)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid    uuid := auth.uid();
  v_banner text;
begin
  if v_uid is null then
    raise exception 'not signed in';
  end if;
  if p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then
    raise exception 'bad player key';
  end if;

  -- Exact 21-key allowlist (20 shop banners + Prism Aurora). '' or
  -- null clears the banner; anything else is refused outright (no
  -- silent store), so a bad client value surfaces instead of
  -- persisting.
  if p_banner is null or p_banner = '' then
    v_banner := null;
  elsif p_banner in (
    'stripe','laurel','checker','wave','peaks','stars','sunset',
    'meadow','candy','honey','blueprint','compass','tread','sakura',
    'tropical','winter','desert','carnival','marble','wood','aurora'
  ) then
    v_banner := p_banner;
  else
    raise exception 'bad banner';
  end if;

  update public.parkle2_leaders
     set banner = v_banner
   where pid = p_pid;

  return found;
end;
$function$;

revoke execute on function public.parkle2_set_banner(text, text) from public;
grant  execute on function public.parkle2_set_banner(text, text) to anon;
grant  execute on function public.parkle2_set_banner(text, text) to authenticated;

-- 3. Verify after running (dashboard):
--   select proname from pg_proc where proname = 'parkle2_set_banner';
--   Behavior probes (at ship time, via the REST door with throwaway
--   anon users + a throwaway pid, then delete the probe row):
--   claim a row via parkle2_submit, set 'wave' -> banner 'wave';
--   set 'aurora' -> banner 'aurora';
--   set 'crown' -> error 'bad banner' (badge keys are refused here);
--   set 'teal' -> error 'bad banner' (color keys are refused here);
--   set 'junk<>' -> error 'bad banner'; a different signed-in user
--   calling with the same pid -> returns false, banner unchanged;
--   set '' -> banner cleared.
