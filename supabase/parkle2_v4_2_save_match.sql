-- PARKLE 2 v4.2: owner-approved save-match restore (Dec 31, 2026, his pick "Match on the save").
-- For the 8 pre-update cloud saves that never had a leaderboard row (no account to match).
-- Restores only when a signed-in player (live session) presents a local save whose
-- player key, max level, coins, owned cosmetics, equipped cosmetics and flair equal the
-- frozen pre-update cloud copy exactly. Accepted risk (owner decision): this is not proof
-- of ownership; anyone holding an exact copy of that save could match it.
-- 5 tries per player key, ever (owner can reset: update parkle2_v4_save_match set tries=0 where pid=...).
-- Every try is logged in parkle2_v4_save_match_log. Never overrides a binding or an open claim. Nothing deleted.
begin;
create table if not exists public.parkle2_v4_save_match(
 pid text primary key check (pid ~ '^[0-9a-f]{32}$'),
 tries int not null default 0, matched_uid uuid, matched_at timestamptz);
alter table public.parkle2_v4_save_match enable row level security;
revoke all on public.parkle2_v4_save_match from public,anon,authenticated,service_role;

create table if not exists public.parkle2_v4_save_match_log(
 id bigint generated always as identity primary key, pid text not null, uid uuid not null,
 matched boolean not null, at timestamptz not null default now());
alter table public.parkle2_v4_save_match_log enable row level security;
revoke all on public.parkle2_v4_save_match_log from public,anon,authenticated,service_role;

-- Owned flair lists, normalized the way the game itself cleans them (flairInit): sorted,
-- distinct strings, 'halo' dropped from borders. Equipped flair is left out (public anyway).
create or replace function public.parkle2_v4_flair_list(p jsonb, k text) returns text
 language sql immutable set search_path=pg_catalog as $$
 select coalesce(string_agg(x,',' order by x),'') from (
  select distinct e as x from jsonb_array_elements_text(
   case when jsonb_typeof(p->'flair')='object' and jsonb_typeof(p->'flair'->k)='array' then p->'flair'->k else '[]'::jsonb end) e
  where char_length(e)<=24 and not (k='borders' and e='halo')) q
$$;
create or replace function public.parkle2_v4_save_fp(p jsonb) returns text
 language sql immutable set search_path=pg_catalog,public as $$
 select md5(coalesce(p->>'pid','')||'|'||coalesce(p->>'max','')||'|'||coalesce(p->>'coins','')||'|'||
  coalesce((p->'own')::text,'null')||'|'||coalesce((p->'eq')::text,'null')||'|'||
  public.parkle2_v4_flair_list(p,'badges')||'|'||public.parkle2_v4_flair_list(p,'colors')||'|'||
  public.parkle2_v4_flair_list(p,'banners')||'|'||public.parkle2_v4_flair_list(p,'borders'))
$$;
revoke all on function public.parkle2_v4_flair_list(jsonb,text) from public,anon,authenticated,service_role;
revoke all on function public.parkle2_v4_save_fp(jsonb) from public,anon,authenticated,service_role;

create or replace function public.parkle2_v4_adopt_by_save(p_pid text, p_save text)
 returns boolean language plpgsql security definer set search_path=public,extensions as $$
declare m public.parkle2_v4_save_match%rowtype; r public.parkle2_saves%rowtype; j jsonb; c text; cloud jsonb;
begin
 if auth.uid() is null or p_pid is null or p_pid !~ '^[0-9a-f]{32}$' or p_save is null or char_length(p_save)>400000 then return false; end if;
 if not public.parkle2_v4_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if public.parkle2_v4_bound(p_pid) then return true; end if;
 select * into m from public.parkle2_v4_save_match where pid=p_pid for update;
 if not found or m.matched_uid is not null or m.tries>=5 then return false; end if;
 update public.parkle2_v4_save_match set tries=tries+1 where pid=p_pid;
 if exists(select 1 from public.parkle2_bindings where pid=p_pid) then return false; end if;
 if exists(select 1 from public.parkle2_claims where pid=p_pid and consumed_at is null and expires_at>now()) then return false; end if;
 begin j:=p_save::jsonb; exception when others then return false; end;
 if jsonb_typeof(j)<>'object' or j->>'pid' is distinct from p_pid then return false; end if;
 select b.save::jsonb||jsonb_build_object('pid',b.pid) into cloud from parkle2_backup_20270101.parkle2_saves b
  where b.pid=p_pid and pg_input_is_valid(b.save,'jsonb');
 if cloud is null or public.parkle2_v4_save_fp(j)<>public.parkle2_v4_save_fp(cloud) then
  insert into public.parkle2_v4_save_match_log(pid,uid,matched) values(p_pid,auth.uid(),false); return false; end if;
 select * into r from public.parkle2_saves where pid=p_pid for update;
 if not found then return false; end if;
 if r.state<>'ESTABLISHED' then
  insert into public.parkle2_v4_claim_archive(pid,claim_id,raw_save,max_level) values(p_pid,gen_random_uuid(),r.save,r.max_level);
  insert into public.parkle2_v4_retired values(encode(digest(r.code,'sha256'),'hex')) on conflict do nothing;
  c:=public.parkle2_v4_new_code();
  update public.parkle2_saves set code=c,state='ESTABLISHED',prev_code=null,prev_code_expires_at=null,
   device=null,device_trusted=false,provisional=false,claim_hold=false where pid=p_pid;
 end if;
 insert into public.parkle2_bindings(pid,uid,via) values(p_pid,auth.uid(),'v4:save-match');
 insert into public.parkle2_establish_log(pid,uid,via) values(p_pid,auth.uid(),'v4:save-match');
 update public.parkle2_v4_save_match set matched_uid=auth.uid(),matched_at=now() where pid=p_pid;
 insert into public.parkle2_v4_save_match_log(pid,uid,matched) values(p_pid,auth.uid(),true);
 perform public.parkle2_v4_rekey(p_pid);
 return true;
end $$;
revoke all on function public.parkle2_v4_adopt_by_save(text,text) from public,anon,service_role;
grant execute on function public.parkle2_v4_adopt_by_save(text,text) to authenticated;
commit;
-- Population (production, run once): the pre-update saves with no rank-snapshot owner and no binding.
-- insert into public.parkle2_v4_save_match(pid)
--  select b.pid from parkle2_backup_20270101.parkle2_saves b
--  where b.pid not in (select pid from public.parkle2_v4_legacy_owner)
--    and b.pid not in (select pid from public.parkle2_bindings) on conflict do nothing;
