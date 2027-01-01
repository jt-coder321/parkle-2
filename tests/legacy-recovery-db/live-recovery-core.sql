CREATE OR REPLACE FUNCTION public.parkle2_cloud_put(p_pid text, p_device text, p_save text, p_max integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.parkle2_saves%rowtype; c text; m int; payload text;
begin
 if auth.uid() is null or p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then return null; end if;
 if p_save is null or octet_length(p_save)>400000 then return null; end if;
 if not public.parkle2_v4_write_rate() then return null; end if;
 if not pg_input_is_valid(p_save,'jsonb') then return null; end if;
 if jsonb_typeof(p_save::jsonb)<>'object' then return null; end if;
 payload:=(p_save::jsonb-'pcode'-'pid'-'anaQ'-'identityStamp')::text;
 m:=greatest(1,least(coalesce(p_max,1),100000));
 perform public.parkle2_v4_lock();
 if not public.parkle2_v4_register(p_pid) then return null; end if;
 select * into r from public.parkle2_saves where pid=p_pid;
 if found then
  if r.state<>'ESTABLISHED' or r.claim_hold then return null; end if;
  update public.parkle2_saves set save=case when m>=max_level then payload else save end,
   max_level=greatest(max_level,m),updated_at=now(),device_trusted=false
   where pid=p_pid;
  return r.code;
 end if;
 c:=public.parkle2_v4_new_code();
 insert into public.parkle2_saves(pid,code,device,max_level,save,state,device_trusted,provisional,created_by)
 values(p_pid,c,null,m,payload,'ESTABLISHED',false,false,auth.uid());
 return c;
end $function$;
CREATE OR REPLACE FUNCTION public.parkle2_v4_ack_claim(p_pid text, p_code text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
 if not public.parkle2_v4_write_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if not public.parkle2_v4_bound(p_pid) then return false; end if;
 update public.parkle2_saves set claim_hold=false where pid=p_pid and state='ESTABLISHED' and code=p_code and case when pg_input_is_valid(save,'jsonb') then jsonb_typeof(save::jsonb)='object' else false end;
 return found;
end $function$;
CREATE OR REPLACE FUNCTION public.parkle2_v4_bound(p_pid text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 select exists(select 1 from public.parkle2_v4_release where enabled) and public.parkle2_v4_session_live() and exists(select 1 from public.parkle2_bindings b where b.pid=p_pid and b.uid=auth.uid())
$function$;
CREATE OR REPLACE FUNCTION public.parkle2_v4_claim_pending(p_pid text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 select public.parkle2_v4_bound(p_pid) and exists(select 1 from public.parkle2_saves where pid=p_pid and state='ESTABLISHED' and claim_hold)
$function$;
CREATE OR REPLACE FUNCTION public.parkle2_v4_lock()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
begin
 perform set_config('lock_timeout','2s',true);
 perform pg_advisory_xact_lock(82402,4);
 if not exists(select 1 from public.parkle2_v4_release where enabled) then raise exception 'backup service paused' using errcode='55000'; end if;
 if auth.uid() is not null and not public.parkle2_v4_session_live() then
   raise exception 'session no longer active' using errcode='42501';
 end if;
end $function$;
CREATE OR REPLACE FUNCTION public.parkle2_v4_my_backup(p_pid text)
 RETURNS TABLE(pid text, max_level integer, save text, code text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 select s.pid,s.max_level,case when pg_input_is_valid(s.save,'jsonb') then (s.save::jsonb-'pcode'-'pid'-'anaQ'-'identityStamp')::text else s.save end,s.code from public.parkle2_saves s
 where s.pid=p_pid and s.state='ESTABLISHED' and public.parkle2_v4_bound(p_pid)
$function$;
CREATE OR REPLACE FUNCTION public.parkle2_v4_rate()
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$select public.parkle2_v4_quota('v4',10,600)$function$;
