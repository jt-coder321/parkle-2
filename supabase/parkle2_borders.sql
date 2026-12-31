-- Apply before publishing the Borders client. Ownership follows client-side Flair.
begin;
alter table public.parkle2_leaders add column if not exists name_border text
 check (name_border in ('stormline'));
grant select (name_border) on public.parkle2_leaders to anon, authenticated;
create or replace function public.parkle2_set_border(p_border text)
returns void language sql security definer set search_path = '' as $$
 update public.parkle2_leaders set name_border=p_border
 where id=auth.uid() and name_border is distinct from p_border;
$$;
revoke all on function public.parkle2_set_border(text) from public, anon;
grant execute on function public.parkle2_set_border(text) to authenticated;
commit;
