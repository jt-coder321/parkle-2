-- Parkle2 recovery integrity follow-up. Based on verified production v4.2 RPC bodies.
-- Existing first-open setting and ownership decisions are unchanged.
-- Deploy database first: existing clients can resume the standard claim hold on a later backup.
-- Do not run against production until the release owner approves the candidate.
begin;
-- Fail closed on unexpected baseline. First-open config must already exist; do not create/enable it here.
do $guard$
begin
 if to_regclass('public.parkle2_v4_first_open_cfg') is null
    or to_regclass('public.parkle2_v4_save_match_log') is null
    or to_regclass('parkle2_backup_20270101.parkle2_saves') is null then
  raise exception 'Unexpected recovery baseline; inspect live schema before applying';
 end if;
end $guard$;
-- The definitions below were captured read-only from production; fail on drift.
do $baseline$
declare r record;
begin
 if current_setting('parkle2.v4_recovery_integrity_reviewed',true) is distinct from 'yes' then
  raise exception 'Explicit isolated review / release approval required';
 end if;
 for r in select * from (values
  ('public.parkle2_cloud_put(text,text,text,integer)','d88e04183d8732009c0de736bb6dec42'),
  ('public.parkle2_v4_ack_claim(text,text)','4aa14626ac549f24eec015f6f89d51a6'),
  ('public.parkle2_v4_adopt_by_save(text,text)','ae69c71ae2eea7c158be570fd5ac8fd8'),
  ('public.parkle2_v4_adopt_legacy(text)','6faf679cf7bb0e891e8b3f0220c6747a'),
  ('public.parkle2_v4_bound(text)','8929996c66ebbac0eee033f0700033b9'),
  ('public.parkle2_v4_claim_pending(text)','e3291dfa83b0b49d503de5619a8dab7d'),
  ('public.parkle2_v4_lock()','f45ecb6c62ed5071701351d683e9af4e'),
  ('public.parkle2_v4_my_backup(text)','4f2d11c0c9793dfbbf53ab43d6bef3f7'),
  ('public.parkle2_v4_rate()','f9d2000b2034523e9538c2696e9329e1')
 ) v(signature,expected)
 loop
  if not exists(select 1 from pg_proc where oid=to_regprocedure(r.signature) and md5(prosrc)=r.expected) then
   raise exception 'Recovery baseline drift: %',r.signature;
  end if;
 end loop;
end $baseline$;

create index if not exists parkle2_v4_save_match_log_uid_pid_at_idx
 on public.parkle2_v4_save_match_log(uid,pid,at desc);
CREATE OR REPLACE FUNCTION public.parkle2_v4_adopt_legacy(p_pid text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
   device=null,device_trusted=false,provisional=false,claim_hold=true where pid=p_pid;
 elsif found then
  update public.parkle2_saves set claim_hold=true where pid=p_pid;
 end if;
 insert into public.parkle2_bindings(pid,uid,via) values(p_pid,auth.uid(),v);
 insert into public.parkle2_establish_log(pid,uid,via) values(p_pid,auth.uid(),v);
 perform public.parkle2_v4_rekey(p_pid);
 return true;
end $function$;
CREATE OR REPLACE FUNCTION public.parkle2_v4_adopt_by_save(p_pid text, p_save text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare m public.parkle2_v4_save_match%rowtype; r public.parkle2_saves%rowtype; j jsonb; c text; cloud jsonb;
begin
 if auth.uid() is null or p_pid is null or p_pid !~ '^[0-9a-f]{32}$' or p_save is null or char_length(p_save)>400000 then return false; end if;
 if not public.parkle2_v4_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if public.parkle2_v4_bound(p_pid) then return true; end if;
 select * into m from public.parkle2_v4_save_match where pid=p_pid for update;
 if not found or m.matched_uid is not null then return false; end if;
 if exists(select 1 from public.parkle2_bindings where pid=p_pid) then return false; end if;
 if exists(select 1 from public.parkle2_claims where pid=p_pid and consumed_at is null and expires_at>now()) then return false; end if;
 -- Bound the attempts per signed-in UID and player key, in a rolling ten-minute window.
 -- A different UID's attempts (including exhausted historical tries) cannot lock out this player.
 if (select count(*) from public.parkle2_v4_save_match_log
     where uid=auth.uid() and pid=p_pid and at>now()-interval '10 minutes')>=5 then return false; end if;
 update public.parkle2_v4_save_match set tries=least(tries::bigint+1,2147483647)::integer where pid=p_pid;
 begin j:=p_save::jsonb; exception when invalid_text_representation then
  insert into public.parkle2_v4_save_match_log(pid,uid,matched) values(p_pid,auth.uid(),false); return false;
 end;
 if jsonb_typeof(j)<>'object' or j->>'pid' is distinct from p_pid then
  insert into public.parkle2_v4_save_match_log(pid,uid,matched) values(p_pid,auth.uid(),false); return false;
 end if;
 select b.save::jsonb||jsonb_build_object('pid',b.pid) into cloud from parkle2_backup_20270101.parkle2_saves b
  where b.pid=p_pid and pg_input_is_valid(b.save,'jsonb');
 if cloud is null or public.parkle2_v4_save_fp(j)<>public.parkle2_v4_save_fp(cloud) then
  insert into public.parkle2_v4_save_match_log(pid,uid,matched) values(p_pid,auth.uid(),false); return false; end if;
 select * into r from public.parkle2_saves where pid=p_pid for update;
 if not found then
  insert into public.parkle2_v4_save_match_log(pid,uid,matched) values(p_pid,auth.uid(),false); return false;
 end if;
 if r.state<>'ESTABLISHED' then
  insert into public.parkle2_v4_claim_archive(pid,claim_id,raw_save,max_level) values(p_pid,gen_random_uuid(),r.save,r.max_level);
  insert into public.parkle2_v4_retired values(encode(digest(r.code,'sha256'),'hex')) on conflict do nothing;
  c:=public.parkle2_v4_new_code();
  update public.parkle2_saves set code=c,state='ESTABLISHED',prev_code=null,prev_code_expires_at=null,
   device=null,device_trusted=false,provisional=false,claim_hold=true where pid=p_pid;
 else
  update public.parkle2_saves set claim_hold=true where pid=p_pid;
 end if;
 insert into public.parkle2_bindings(pid,uid,via) values(p_pid,auth.uid(),'v4:save-match');
 insert into public.parkle2_establish_log(pid,uid,via) values(p_pid,auth.uid(),'v4:save-match');
 update public.parkle2_v4_save_match set matched_uid=auth.uid(),matched_at=now() where pid=p_pid;
 insert into public.parkle2_v4_save_match_log(pid,uid,matched) values(p_pid,auth.uid(),true);
 perform public.parkle2_v4_rekey(p_pid);
 return true;
end $function$;
revoke all on function public.parkle2_v4_adopt_legacy(text) from public,anon,service_role;
grant execute on function public.parkle2_v4_adopt_legacy(text) to authenticated;
revoke all on function public.parkle2_v4_adopt_by_save(text,text) from public,anon,service_role;
grant execute on function public.parkle2_v4_adopt_by_save(text,text) to authenticated;
commit;

