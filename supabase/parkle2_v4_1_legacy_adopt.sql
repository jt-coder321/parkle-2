-- PARKLE 2 v4.1: owner-approved auto-restore for pre-update players (Dec 31, 2026).
-- A player's save is restored with no action only when the request comes from the
-- exact signed-in account (live session) that owned that player's rank row before
-- the v4 cutover. Accepted trade-off (owner decision): a save taken over before the
-- cutover stays with whoever held it. Never overrides an existing verified binding
-- or an open recovery claim approved for another account. Nothing is deleted.
begin;
create table if not exists public.parkle2_v4_legacy_owner(
 pid text primary key check (pid ~ '^[0-9a-f]{32}$'),
 uid uuid not null, source text not null, created_at timestamptz not null default now());
alter table public.parkle2_v4_legacy_owner enable row level security;
revoke all on public.parkle2_v4_legacy_owner from public,anon,authenticated,service_role;

create or replace function public.parkle2_v4_adopt_legacy(p_pid text)
 returns boolean language plpgsql security definer set search_path=public,extensions as $$
declare r public.parkle2_saves%rowtype; c text;
begin
 if auth.uid() is null or p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then return false; end if;
 if not public.parkle2_v4_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if public.parkle2_v4_bound(p_pid) then return true; end if;
 if not exists(select 1 from public.parkle2_v4_legacy_owner o where o.pid=p_pid and o.uid=auth.uid()) then return false; end if;
 if exists(select 1 from public.parkle2_bindings where pid=p_pid) then return false; end if;
 if exists(select 1 from public.parkle2_claims where pid=p_pid and consumed_at is null and expires_at>now()
   and approved_uid is distinct from auth.uid()) then return false; end if;
 select * into r from public.parkle2_saves where pid=p_pid for update;
 if found and r.state<>'ESTABLISHED' then
  insert into public.parkle2_v4_claim_archive(pid,claim_id,raw_save,max_level) values(p_pid,gen_random_uuid(),r.save,r.max_level);
  insert into public.parkle2_v4_retired values(encode(digest(r.code,'sha256'),'hex')) on conflict do nothing;
  c:=public.parkle2_v4_new_code();
  update public.parkle2_saves set code=c,state='ESTABLISHED',prev_code=null,prev_code_expires_at=null,
   device=null,device_trusted=false,provisional=false,claim_hold=false where pid=p_pid;
 end if;
 insert into public.parkle2_bindings(pid,uid,via) values(p_pid,auth.uid(),'v4:legacy-session');
 insert into public.parkle2_establish_log(pid,uid,via) values(p_pid,auth.uid(),'v4:legacy-session');
 perform public.parkle2_v4_rekey(p_pid);
 return true;
end $$;
revoke all on function public.parkle2_v4_adopt_legacy(text) from public,anon,service_role;
grant execute on function public.parkle2_v4_adopt_legacy(text) to authenticated;
commit;
-- Population (run once, separately): production uses the frozen pre-cutover rank
-- snapshot, never the live table:
-- insert into public.parkle2_v4_legacy_owner(pid,uid,source)
--  select b.pid,(array_agg(b.id))[1],'rank-snapshot-20270101' from parkle2_backup_20270101.parkle2_leaders b
--  where b.pid ~ '^[0-9a-f]{32}$' and b.id is not null group by b.pid having count(distinct b.id)=1
--  on conflict do nothing;
