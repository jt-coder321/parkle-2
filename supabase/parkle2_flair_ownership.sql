-- Deploy before client PR #187. Run once, atomically. No leaderboard read-grant changes.
begin;
create schema parkle2_flair_private;
revoke all on schema parkle2_flair_private from public, anon, authenticated;
create table parkle2_flair_private.sessions(
 pid text not null, uid uuid not null references auth.users(id) on delete cascade,
 primary key(pid,uid)
);
revoke all on parkle2_flair_private.sessions from public,anon,authenticated;

-- Bind existing leaderboard identities once. A later leaderboard submission
-- must never turn an unlinked backup into proof of ownership.
insert into parkle2_flair_private.sessions(pid,uid)
 select pid,id from public.parkle2_leaders where pid is not null;
-- A public PID locates a row. Only the original UID or a verified recovery may edit it.
create function parkle2_flair_private.owns(k text) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (
 (exists(select from public.parkle2_leaders where pid=k and id=auth.uid()) and not exists(select from public.parkle2_saves where pid=k)) or
 exists(select from parkle2_flair_private.sessions where pid=k and uid=auth.uid()))
$$;

-- Retain the exact production backup implementation behind an authorization check.
alter function public.parkle2_cloud_put(text,text,text,integer) set schema parkle2_flair_private;
revoke all on function parkle2_flair_private.parkle2_cloud_put(text,text,text,integer) from public,anon,authenticated;
create function public.parkle2_cloud_put(p_pid text,p_device text,p_save text,p_max integer)
returns text language plpgsql security definer set search_path='' as $$
declare result text; existing public.parkle2_saves%rowtype;
begin
 if auth.uid() is null or p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then
  raise exception 'unauthorized' using errcode='42501';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(p_pid,0));
 select * into existing from public.parkle2_saves where pid=p_pid for update;
 if found then
  if not parkle2_flair_private.owns(p_pid)
    and (existing.device is null or existing.device is distinct from p_device)
    and (existing.code is null or existing.code is distinct from (p_save::jsonb->>'pcode'))
  then raise exception 'recovery required' using errcode='42501'; end if;
 elsif exists(select from public.parkle2_leaders where pid=p_pid)
       and not parkle2_flair_private.owns(p_pid) then
  raise exception 'recovery required' using errcode='42501';
 end if;
 result:=parkle2_flair_private.parkle2_cloud_put(p_pid,p_device,p_save,p_max);
 insert into parkle2_flair_private.sessions values(p_pid,auth.uid()) on conflict do nothing;
 return result;
end $$;
revoke all on function public.parkle2_cloud_put(text,text,text,integer) from public,anon;
grant execute on function public.parkle2_cloud_put(text,text,text,integer) to authenticated;

-- Keep the shipped one-argument Frame RPC. No defaults on this overload.
create or replace function public.parkle2_set_border(p_pid text,p_border text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'not signed in'; end if;
 if p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then raise exception 'bad player key'; end if;
 if p_border is not null and p_border not in ('rosewater','matchday','blacktie','stormline','nightdrive','spectrum','evergreen','candycane','holly','frost','yuletide','polarnight','soda','pepper','runway','fireflies','limelight','eclipse','halo') then raise exception 'bad border'; end if;
 if not parkle2_flair_private.owns(p_pid) then return false; end if;
 update public.parkle2_leaders set name_border=p_border where pid=p_pid;
 return found;
end;
$$;
revoke all on function public.parkle2_set_border(text,text) from public,anon;
grant execute on function public.parkle2_set_border(text,text) to authenticated;

-- Wrap the three existing RPCs without duplicating their allowlists.
do $migration$
declare cat text; fn text;
begin
 foreach cat in array array['badge','color','banner'] loop
  fn:='parkle2_set_'||cat;
  execute format('alter function public.%I(text,text) set schema parkle2_flair_private',fn);
  execute format('revoke all on function parkle2_flair_private.%I(text,text) from public,anon,authenticated',fn);
  execute format($ddl$
    create function public.%1$I(p_pid text,%2$I text default null)
    returns boolean language plpgsql security definer set search_path='' as $body$
    begin
     if not parkle2_flair_private.owns(p_pid) then return false; end if;
     return parkle2_flair_private.%1$I($1,$2);
    end $body$
  $ddl$,fn,'p_'||cat);
  execute format('revoke all on function public.%I(text,text) from public,anon',fn);
  execute format('grant execute on function public.%I(text,text) to authenticated',fn);
 end loop;
end $migration$;
notify pgrst,'reload schema';
commit;
