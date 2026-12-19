-- Review, then run once in Supabase SQL editor. Idempotent where practical.
-- Leaderboard: cap claimed level at the game's 1000 levels, never lower.
alter table public.parkle2_leaders
  drop constraint if exists parkle2_leaders_level_check;
alter table public.parkle2_leaders
  add constraint parkle2_leaders_level_check check (level between 0 and 1000);
create index if not exists parkle2_leaders_rank_idx
  on public.parkle2_leaders (level desc, updated_at asc);
create or replace function public.parkle2_leader_never_lower()
returns trigger language plpgsql as $$
begin
  if new.level < old.level then new.level := old.level; end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists parkle2_leader_never_lower on public.parkle2_leaders;
create trigger parkle2_leader_never_lower
  before update on public.parkle2_leaders
  for each row execute function public.parkle2_leader_never_lower();

-- Analytics aggregate for the hidden page: clients should call this RPC
-- instead of selecting up to 10,000 raw rows. After the client switches,
-- revoke direct select from anon/authenticated.
create or replace function public.parkle2_analytics_aggregate()
returns table(level int, event text, booster text, moves bigint, sec bigint, count bigint)
language sql stable security definer set search_path = public as $$
  select level, event, booster, sum(moves), sum(sec), sum(count)
  from public.parkle2_analytics
  group by level, event, booster
$$;
revoke all on function public.parkle2_analytics_aggregate() from public;
grant execute on function public.parkle2_analytics_aggregate() to anon, authenticated;
-- After client RPC switch:
-- revoke select on public.parkle2_analytics from anon, authenticated;
-- drop policy if exists "anyone can read anonymous analytics" on public.parkle2_analytics;
