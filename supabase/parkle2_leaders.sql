-- Parkle 2 shared leaderboard. Run once in your Supabase project's SQL Editor.
-- Players sign in anonymously (no account), and each one can only write their own row.
create table if not exists public.parkle2_leaders (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 16),
  level integer not null default 0 check (level between 0 and 100000),
  updated_at timestamptz not null default now()
);
alter table public.parkle2_leaders enable row level security;
drop policy if exists "Anyone can read the Parkle 2 board" on public.parkle2_leaders;
create policy "Anyone can read the Parkle 2 board" on public.parkle2_leaders for select using (true);
drop policy if exists "Players add their own row" on public.parkle2_leaders;
create policy "Players add their own row" on public.parkle2_leaders for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Players update their own row" on public.parkle2_leaders;
create policy "Players update their own row" on public.parkle2_leaders for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
grant select on public.parkle2_leaders to anon, authenticated;
grant insert, update on public.parkle2_leaders to authenticated;
