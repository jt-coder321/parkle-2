-- PARKLE 2 v4.3: owner-chosen "fully automated" restore (Dec 31, 2026, 7:08 PM, his words "fully automated").
-- After the same-account check, a pre-update save that nobody has bound yet goes to the
-- first signed-in player (live session) who opens the game with that player key.
-- Owner accepted the risk: this is a player-key-only restore; anyone who knew a key first could claim it.
-- Guards: pre-update saves only, first claim wins, never over a binding or an open claim,
-- one first-open claim per account, every claim logged, old save archived, nothing deleted.
-- Owner can switch it off: update public.parkle2_v4_first_open_cfg set enabled=false;
begin;
create table if not exists public.parkle2_v4_first_open_cfg(id int primary key default 1 check(id=1), enabled boolean not null default true);
insert into public.parkle2_v4_first_open_cfg(id,enabled) values(1,true) on conflict (id) do nothing;
alter table public.parkle2_v4_first_open_cfg enable row level security;
revoke all on public.parkle2_v4_first_open_cfg from public,anon,authenticated,service_role;

create or replace function public.parkle2_v4_adopt_legacy(p_pid text)
 returns boolean language plpgsql security definer set search_path=public,extensions as $$
declare r public.parkle2_saves%rowtype; c text; v text;
begin
 if auth.uid() is null or p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then return false; end if;
 if not public.parkle2_v4_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if public.parkle2_v4_bound(p_pid) then return true; end if;
 if exists(select 1 from public.parkle2_bindings where pid=p_pid) then return false; end if;
 if exists(select 1 from public.parkle2_v4_legacy_owner o where o.pid=p_pid and o.uid=auth.uid()) then
  if exists(select 1 from public.parkle2_claims where pid=p_pid and consumed_at is null and expires_at>now()
    and approved_uid is distinct from auth.uid()) then return false; end if;
  v:='v4:legacy-session';
 else
  if not coalesce((select enabled from public.parkle2_v4_first_open_cfg where id=1),false) then return false; end if;
  if not exists(select 1 from parkle2_backup_20270101.parkle2_saves b where b.pid=p_pid) then return false; end if;
  if exists(select 1 from public.parkle2_claims where pid=p_pid and consumed_at is null and expires_at>now()) then return false; end if;
  if exists(select 1 from public.parkle2_bindings where uid=auth.uid() and via='v4:first-open') then return false; end if;
  v:='v4:first-open';
 end if;
 select * into r from public.parkle2_saves where pid=p_pid for update;
 if found and r.state<>'ESTABLISHED' then
  insert into public.parkle2_v4_claim_archive(pid,claim_id,raw_save,max_level) values(p_pid,gen_random_uuid(),r.save,r.max_level);
  insert into public.parkle2_v4_retired values(encode(digest(r.code,'sha256'),'hex')) on conflict do nothing;
  c:=public.parkle2_v4_new_code();
  update public.parkle2_saves set code=c,state='ESTABLISHED',prev_code=null,prev_code_expires_at=null,
   device=null,device_trusted=false,provisional=false,claim_hold=false where pid=p_pid;
 end if;
 insert into public.parkle2_bindings(pid,uid,via) values(p_pid,auth.uid(),v);
 insert into public.parkle2_establish_log(pid,uid,via) values(p_pid,auth.uid(),v);
 perform public.parkle2_v4_rekey(p_pid);
 return true;
end $$;
revoke all on function public.parkle2_v4_adopt_legacy(text) from public,anon,service_role;
grant execute on function public.parkle2_v4_adopt_legacy(text) to authenticated;
commit;
