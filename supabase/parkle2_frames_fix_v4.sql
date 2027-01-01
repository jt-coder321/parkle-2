-- PARKLE 2 STRICT V4 CANDIDATE — NOT APPROVED FOR PRODUCTION.
-- Direct migration from pre-v3, verified definitions only. No automatic legacy claims.
-- The v3 storage names are retained for compatibility; no legacy code window.
begin;
-- Deliberate release gate: this file is a review candidate. A DBA must
-- opt in within the isolated test connection before invoking it.
do $$begin
 if current_setting('parkle2.v4_candidate_reviewed',true) is distinct from 'yes'
 then raise exception 'candidate only: explicit isolated staging acknowledgement required'; end if;
 if has_schema_privilege('anon','public','CREATE') or has_schema_privilege('authenticated','public','CREATE')
 then raise exception 'unsafe public schema CREATE grant'; end if;
end $$;
-- Refuse an already deployed v3. Its trust cannot be upgraded automatically.
do $$ begin
 if to_regclass('public.parkle2_v3_config') is not null
 and to_regclass('public.parkle2_v4_release') is null then
   raise exception 'v3 already exists: stop and review existing trust state';
 end if;
end $$;
-- Source checksum gate is copied from the supplied verified v3 rollback.
-- Still requires operator comparison of full definitions, ACL/RLS and schema.
do $$declare r record; begin
 if to_regclass('public.parkle2_v4_release') is not null then return; end if;
 for r in select * from (values
  ('public.parkle2_ana_read(text,integer,integer)','f7646003960990314a6c48ea3c16cd7a'),
  ('public.parkle2_cloud_device(text)','e0d650fcedf861b3953aa51746f2f80e'),
  ('public.parkle2_cloud_get(text)','9b1c38dc0ef6d875724c04e22cc210d8'),
  ('public.parkle2_cloud_put(text,text,text,integer)','4eea027484c88524033e1185d2c3a664'),
  ('public.parkle2_player_read(text,integer,integer)','599d3f5c84e344c44a523def5ae30b22'),
  ('public.parkle2_player_touch(text,text,text,text,boolean,text,text,text,text,text)','1e67715ebdd04a32b913b3b358d94d09'),
  ('public.parkle2_set_badge(text,text)','554218a70a7cc8b9ddeeacb7e229a5c2'),
  ('public.parkle2_set_banner(text,text)','e9b7c4593ad8f30e07487abd1c8c4ba9'),
  ('public.parkle2_set_border(text)','bcf045d9b18ea6f50a001c97d0c8c57a'),
  ('public.parkle2_set_color(text,text)','150c81694585ac308760c50cbfedcd81'),
  ('public.parkle2_submit(text,text,integer,integer,integer,text)','1ce1bd51c53704c024874b93c0f54fc4')
 ) t(signature,expected) loop
  if not exists(select 1 from pg_proc where oid=to_regprocedure(r.signature) and md5(prosrc)=r.expected)
  then raise exception 'pre-v4 source drift: %',r.signature; end if;
 end loop;
end $$;
create table if not exists public.parkle2_v4_release(id boolean primary key default true check(id));
insert into public.parkle2_v4_release(id) values(true) on conflict do nothing;
alter table public.parkle2_v4_release add column if not exists enabled boolean not null default true;
alter table public.parkle2_v4_release enable row level security;
revoke all on public.parkle2_v4_release from public, anon, authenticated, service_role;


create extension if not exists pgcrypto;
set local search_path=public,extensions,pg_catalog;

-- ------------------------------------------------------------- config
create table if not exists public.parkle2_v3_config (
  key text primary key, value text not null);
insert into public.parkle2_v3_config(key, value) values
  ('prev_code_window_days','0'), ('claim_expiry_days','7'),
  ('attempt_max_fails','10'), ('attempt_window_minutes','10'),
  ('attempt_cooldown_minutes','5')
on conflict (key) do nothing;
alter table public.parkle2_v3_config enable row level security;
revoke all on public.parkle2_v3_config from public, anon, authenticated, service_role;

-- ------------------------------------------------- saves trust state
alter table public.parkle2_saves
  add column if not exists state text not null default 'UNESTABLISHED',
  add column if not exists prev_code text,
  add column if not exists prev_code_expires_at timestamptz,
  add column if not exists device_trusted boolean not null default false,
  add column if not exists provisional boolean not null default false,
  add column if not exists created_by uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='parkle2_saves_state_check') then
    alter table public.parkle2_saves add constraint parkle2_saves_state_check
      check (state in ('UNESTABLISHED','ESTABLISHED'));
  end if;
  if not exists (select 1 from pg_constraint where conname='parkle2_saves_prev_code_check') then
    alter table public.parkle2_saves add constraint parkle2_saves_prev_code_check
      check (prev_code is null or prev_code ~ '^[A-HJ-NP-Z2-9]{8}$');
  end if;
end $$;
-- Historical devices remain untrusted; no device-based authentication.
alter table public.parkle2_leaders
  add column if not exists pid_via text;
-- ------------------------------------------------------- new tables
create table if not exists public.parkle2_bindings (
  pid text not null check (pid ~ '^[0-9a-f]{32}$'),
  uid uuid not null,
  via text not null,
  created_at timestamptz not null default now(),
  primary key (pid, uid));
create table if not exists public.parkle2_establish_log (
  id bigint generated always as identity primary key,
  pid text not null, uid uuid, via text not null,
  created_at timestamptz not null default now());
create table if not exists public.parkle2_claims (
  id uuid primary key default gen_random_uuid(),
  pid text not null check (pid ~ '^[0-9a-f]{32}$'),
  claim_hash text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz, consumed_by uuid,
  disputed boolean not null default false,
  revoke_uids uuid[] not null default '{}',
  orphan_leader_id uuid,
  claim_pending boolean not null default false,
  claim_pending_until timestamptz,
  issued_via text,
  created_at timestamptz not null default now());
create unique index if not exists parkle2_saves_prev_code_uniq
  on public.parkle2_saves(prev_code) where prev_code is not null;
create unique index if not exists parkle2_claims_one_open_per_pid
  on public.parkle2_claims(pid) where consumed_at is null;
create table if not exists public.parkle2_attempts (
  session_key text primary key,
  fails integer not null default 0,
  window_start timestamptz not null default now(),
  cooldown_until timestamptz);
alter table public.parkle2_bindings enable row level security;
alter table public.parkle2_establish_log enable row level security;
alter table public.parkle2_claims enable row level security;
alter table public.parkle2_attempts enable row level security;
revoke all on public.parkle2_bindings, public.parkle2_establish_log,
  public.parkle2_claims, public.parkle2_attempts
  from public, anon, authenticated, service_role;

-- DB-5 (fix round): issuing a claim for a pid supersedes (deletes)
-- every prior unconsumed claim for that pid, expired or not — an
-- expired claim can never block re-issuance again.
create or replace function public.parkle2_v3_claim_supersede()
returns trigger language plpgsql security definer set search_path to 'public'
as $f$
begin
  perform pg_advisory_xact_lock(82402,4);
  delete from public.parkle2_claims
   where pid = new.pid and consumed_at is null and id <> new.id;
  return new;
end $f$;
drop trigger if exists parkle2_claims_supersede on public.parkle2_claims;
create trigger parkle2_claims_supersede
  before insert on public.parkle2_claims
  for each row execute function public.parkle2_v3_claim_supersede();

-- --------------------------------------------------- internal helpers
-- Not part of the client RPC surface: EXECUTE revoked from everyone
-- except the owner; called only from SECURITY DEFINER bodies below.
create or replace function public.parkle2_v3_cfg(p_key text)
returns integer language sql stable security definer set search_path to 'public'
as $f$ select coalesce((select value::integer from public.parkle2_v3_config where key = p_key), 0) $f$;

create or replace function public.parkle2_v3_norm(p_code text)
returns text language sql immutable
as $f$ select upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) $f$;

create or replace function public.parkle2_v3_gen_code()
returns text language plpgsql security definer set search_path to 'public', 'extensions'
as $f$
declare c text := ''; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int; b bytea;
begin
  -- SEC-7 (fix round): CSPRNG via pgcrypto gen_random_bytes.
  -- 256 is an exact multiple of 32, so byte % 32 is unbiased.
  b := gen_random_bytes(8);
  for i in 0..7 loop c := c || substr(alphabet, 1 + (get_byte(b, i) % 32), 1); end loop;
  return c;
end $f$;


-- Strict trust boundary. Lock both tables so the historical snapshot cannot race
-- with pre-release writes. Production must be quiesced before this transaction.
lock table public.parkle2_saves, public.parkle2_leaders, public.parkle2_players in access exclusive mode;
create table if not exists public.parkle2_v4_reserved(pid text primary key);
insert into public.parkle2_v4_reserved select pid from public.parkle2_saves
 union select pid from public.parkle2_leaders where pid is not null
 union select pid from public.parkle2_players where pid is not null on conflict do nothing;
create table if not exists public.parkle2_v4_retired(code_hash text primary key);
insert into public.parkle2_v4_retired
 select encode(digest(code,'sha256'),'hex') from public.parkle2_saves where state='UNESTABLISHED' and code is not null
 on conflict do nothing;
create table if not exists public.parkle2_v4_admin_sessions(uid uuid primary key);
alter table public.parkle2_claims add column if not exists approved_uid uuid;
alter table public.parkle2_saves add column if not exists claim_hold boolean not null default false;
alter table public.parkle2_v4_reserved enable row level security;
alter table public.parkle2_v4_retired enable row level security;
alter table public.parkle2_v4_admin_sessions enable row level security;
revoke all on public.parkle2_v4_reserved, public.parkle2_v4_retired, public.parkle2_v4_admin_sessions from public, anon, authenticated, service_role;
-- Never restore a prior code. The old device and historical leaderboard IDs
-- remain in their original rows as data, not authorization evidence.
update public.parkle2_v3_config set value='0' where key='prev_code_window_days';
update public.parkle2_saves set prev_code=null, prev_code_expires_at=null, device_trusted=false
 where state='UNESTABLISHED';
-- Auth account lifecycle must not delete persistent rank progress. The UID is
-- an opaque legacy row ID, not proof; all writes require verified bindings.
alter table public.parkle2_leaders drop constraint if exists parkle2_leaders_id_fkey;
-- Keep existing eight-symbol legacy rows byte-identical; all new codes have 80 bits.
alter table public.parkle2_saves drop constraint if exists parkle2_saves_code_check;
alter table public.parkle2_saves add constraint parkle2_saves_code_check check (
 (state='UNESTABLISHED' and code ~ '^[A-HJ-NP-Z2-9]{8}$') or
 (state='ESTABLISHED' and code ~ '^[A-HJ-NP-Z2-9]{16}$'));
create index if not exists parkle2_attempts_window_idx on public.parkle2_attempts(window_start);
create index if not exists parkle2_v4_bindings_uid_new on public.parkle2_bindings(uid) where via='v4:new';
-- Immutable historic archive (no client access); retains raw legacy/corrupt bytes
-- for support and allows verified local-backup remediation without destroying evidence.
create table if not exists public.parkle2_v4_claim_archive(
 archive_id bigint generated always as identity primary key,
 pid text not null, claim_id uuid not null unique, raw_save text not null,
 max_level integer not null, archived_at timestamptz not null default now()
);
alter table public.parkle2_v4_claim_archive enable row level security;
revoke all on public.parkle2_v4_claim_archive from public,anon,authenticated,service_role;

-- Preserve public SELECT. Remove direct write paths, including old uid setters.
revoke insert, update, delete, truncate on public.parkle2_leaders from public, anon, authenticated, service_role;
revoke all on public.parkle2_saves from public, anon, authenticated, service_role;
revoke execute on function public.parkle2_set_border(text) from public, anon, authenticated, service_role;

-- Use the signed Auth session ID, in addition to the user ID. Supabase
-- access JWTs may remain cryptographically valid after logout; check the live
-- Auth session for privileged operations. No user-supplied session ID is accepted.
create or replace function public.parkle2_v4_session_live() returns boolean
 language plpgsql stable security definer set search_path=pg_catalog as $$
 declare u uuid; sid text;
 begin
  u:=auth.uid();
  sid:=nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'session_id';
  if u is null or sid is null or not pg_input_is_valid(sid,'uuid') then return false; end if;
  return exists(select 1 from auth.sessions s join auth.users a on a.id=s.user_id
    where s.id=sid::uuid and s.user_id=u);
 end $$;
revoke all on function public.parkle2_v4_session_live() from public,anon,authenticated,service_role;

create or replace function public.parkle2_security_version() returns integer
 language plpgsql stable security definer set search_path=public as $$begin return case when public.parkle2_v4_session_live() and exists(select 1 from public.parkle2_v4_release where enabled) then 42 else 0 end; end$$;
revoke all on function public.parkle2_security_version() from public, anon, service_role;
grant execute on function public.parkle2_security_version() to authenticated;

-- A single transaction lock serializes registration, claim issuance, credential
-- rotation, backup writes, and rank mutations. Deliberate low-volume tradeoff;
-- load-test before approval. No PID/credential-key lockout.
create or replace function public.parkle2_v4_lock() returns void
 language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform set_config('lock_timeout','2s',true);
 perform pg_advisory_xact_lock(82402,4);
 if not exists(select 1 from public.parkle2_v4_release where enabled) then raise exception 'backup service paused' using errcode='55000'; end if;
 if auth.uid() is not null and not public.parkle2_v4_session_live() then
   raise exception 'session no longer active' using errcode='42501';
 end if;
end $$;
create or replace function public.parkle2_v4_bound(p_pid text) returns boolean
 language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.parkle2_v4_release where enabled) and public.parkle2_v4_session_live() and exists(select 1 from public.parkle2_bindings b where b.pid=p_pid and b.uid=auth.uid())
$$;
create or replace function public.parkle2_v4_register(p_pid text) returns boolean
 language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is null or p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then return false; end if;
 if public.parkle2_v4_bound(p_pid) then return true; end if;
 if not public.parkle2_v4_session_live() then return false; end if;
 -- At most one fresh identity may be minted per account. Existing verified
 -- recovery bindings do not consume the fresh-registration allowance.
 if exists(select 1 from public.parkle2_bindings where uid=auth.uid() and via='v4:new') then return false; end if;
 if exists(select 1 from public.parkle2_v4_reserved where pid=p_pid)
 or exists(select 1 from public.parkle2_saves where pid=p_pid)
 or exists(select 1 from public.parkle2_leaders where pid=p_pid) then return false; end if;
 insert into public.parkle2_v4_reserved values(p_pid);
 insert into public.parkle2_bindings(pid,uid,via) values(p_pid,auth.uid(),'v4:new');
 insert into public.parkle2_establish_log(pid,uid,via) values(p_pid,auth.uid(),'v4:new');
 return true;
end $$;
create or replace function public.parkle2_v4_new_code() returns text
 language plpgsql security definer set search_path=public,extensions as $$
declare c text; b bytea;
begin
 for i in 1..20 loop
  c:=''; b:=gen_random_bytes(16);
  for j in 0..15 loop c:=c||substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',1+get_byte(b,j)%32,1); end loop;
  if not exists(select 1 from public.parkle2_saves where code=c)
   and not exists(select 1 from public.parkle2_v4_retired where code_hash=encode(digest(c,'sha256'),'hex'))
  then return c; end if;
 end loop;
 raise exception 'credential generation failed';
end $$;
-- Atomic UID quotas before the global mutation lock. Avoid attacker-controlled
-- PID/credential lockouts and avoid full-table cleanup on each request.
create or replace function public.parkle2_v4_quota(p_kind text,p_limit integer,p_seconds integer)
 returns boolean language plpgsql security definer set search_path=public as $$
declare k text; accepted integer;
begin
 if not public.parkle2_v4_session_live() then return false; end if;
 k:=p_kind||':'||auth.uid()::text;
 insert into public.parkle2_attempts(session_key,fails,window_start)
 values(k,1,clock_timestamp()) on conflict(session_key) do update set
 fails=case when parkle2_attempts.window_start<=clock_timestamp()-make_interval(secs=>p_seconds) then 1 else parkle2_attempts.fails+1 end,
 window_start=case when parkle2_attempts.window_start<=clock_timestamp()-make_interval(secs=>p_seconds) then clock_timestamp() else parkle2_attempts.window_start end
 where parkle2_attempts.window_start<=clock_timestamp()-make_interval(secs=>p_seconds) or parkle2_attempts.fails<p_limit
 returning fails into accepted;
 return accepted is not null;
end $$;
create or replace function public.parkle2_v4_rate() returns boolean
 language sql security definer set search_path=public as $$select public.parkle2_v4_quota('v4',10,600)$$;
create or replace function public.parkle2_v4_write_rate() returns boolean
 language sql security definer set search_path=public as $$select public.parkle2_v4_quota('v4-write',120,60)$$;
-- Operator-only maintenance; schedule daily after review, never exposed as an RPC.
create or replace function public.parkle2_v4_prune_attempts() returns bigint
 language plpgsql security definer set search_path=public as $$
declare n bigint;
begin
 delete from public.parkle2_attempts where window_start < clock_timestamp()-interval '1 day';
 get diagnostics n=row_count; return n;
end $$;
-- Do not merge/delete a distinct player identity simply because a session
-- already has a row. The client identifies its row by PID, not UID.
create or replace function public.parkle2_v4_rekey(p_pid text) returns void
 language plpgsql security definer set search_path=public as $$
begin
 if not public.parkle2_v4_bound(p_pid) then return; end if;
 if not exists(select 1 from public.parkle2_leaders where id=auth.uid() and pid is distinct from p_pid) then
  update public.parkle2_leaders set id=auth.uid(),pid_via=null where pid=p_pid and id<>auth.uid();
 end if;
end $$;

create or replace function public.parkle2_cloud_put(p_pid text,p_device text,p_save text,p_max integer)
 returns text language plpgsql security definer set search_path=public as $$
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
end $$;

-- Recovery codes generated under v4 are the only bearer credentials.
-- Never return an unestablished row. No old code or device presentation.
create or replace function public.parkle2_cloud_get(p_code text)
 returns table(pid text,max_level integer,save text)
 language plpgsql security definer set search_path=public as $$
declare n text:=public.parkle2_v3_norm(p_code);
begin
 if not public.parkle2_v4_rate() or n !~ '^[A-HJ-NP-Z2-9]{16}$' then return; end if;
 perform public.parkle2_v4_lock();
 return query select s.pid,s.max_level,(s.save::jsonb-'pcode'-'pid'-'anaQ'-'identityStamp')::text from public.parkle2_saves s
 where s.state='ESTABLISHED' and s.code=n and pg_input_is_valid(s.save,'jsonb');
end $$;
create or replace function public.parkle2_cloud_device(p_device text)
 returns table(pid text,max_level integer,save text)
 language sql security definer set search_path=public as $$
 select s.pid,s.max_level,s.save from public.parkle2_saves s where false
$$;
create or replace function public.parkle2_recover(p_pid text,p_code text)
 returns boolean language plpgsql security definer set search_path=public as $$
declare n text:=public.parkle2_v3_norm(p_code);
begin
 if not public.parkle2_v4_rate() or p_pid is null or n !~ '^[A-HJ-NP-Z2-9]{16}$' then return false; end if;
 perform public.parkle2_v4_lock();
 if not exists(select 1 from public.parkle2_saves s where s.pid=p_pid and s.state='ESTABLISHED' and s.code=n) then return false; end if;
 insert into public.parkle2_bindings(pid,uid,via) values(p_pid,auth.uid(),'v4:recover') on conflict do nothing;
 perform public.parkle2_v4_rekey(p_pid);
 return true;
end $$;
-- A bound session can read its backup and current credential, including after
-- a successful claim whose HTTP response was lost.
create or replace function public.parkle2_v4_my_backup(p_pid text)
 returns table(pid text,max_level integer,save text,code text)
 language sql stable security definer set search_path=public as $$
 select s.pid,s.max_level,case when pg_input_is_valid(s.save,'jsonb') then (s.save::jsonb-'pcode'-'pid'-'anaQ'-'identityStamp')::text else s.save end,s.code from public.parkle2_saves s
 where s.pid=p_pid and s.state='ESTABLISHED' and public.parkle2_v4_bound(p_pid)
$$;

-- Recovery for retained native/browser auth after local storage loss. List
-- only proven bindings for this live session; historic rank UID is not proof.
create or replace function public.parkle2_v4_my_identities()
 returns table(pid text,max_level integer,has_backup boolean)
 language sql stable security definer set search_path=public as $$
 select b.pid,coalesce(s.max_level,l.level,1),s.pid is not null
 from public.parkle2_bindings b left join public.parkle2_saves s on s.pid=b.pid
 left join public.parkle2_leaders l on l.pid=b.pid
 where b.uid=auth.uid() and public.parkle2_v4_bound(b.pid)
 order by b.created_at desc,b.pid limit 50
$$;
revoke all on function public.parkle2_v4_my_identities() from public,anon,service_role;
grant execute on function public.parkle2_v4_my_identities() to authenticated;
-- Hold lookup is own-account only. A restart can safely retrieve and persist
-- the archived claim before retrying acknowledgement, without the claim token.
create or replace function public.parkle2_v4_claim_pending(p_pid text)
 returns boolean language sql stable security definer set search_path=public as $$
 select public.parkle2_v4_bound(p_pid) and exists(select 1 from public.parkle2_saves where pid=p_pid and state='ESTABLISHED' and claim_hold)
$$;
-- DBA-only remediation after independent verification of a known-good local
-- backup, with player consent. Never remove the raw historical archive.
create or replace function public.parkle2_v4_resolve_claim(p_pid text,p_uid uuid,p_case text,p_save text,p_max integer)
 returns boolean language plpgsql security definer set search_path=public as $$
begin
 perform public.parkle2_v4_lock();
 if p_case is null or p_case !~ '^[A-Za-z0-9_-]{1,64}$' or p_save is null or octet_length(p_save)>400000
 or not pg_input_is_valid(p_save,'jsonb') or p_max is null or p_max not between 1 and 100000
 or not exists(select 1 from auth.users where id=p_uid)
 or not exists(select 1 from public.parkle2_bindings where pid=p_pid and uid=p_uid)
 or not exists(select 1 from public.parkle2_v4_claim_archive where pid=p_pid) then return false; end if;
 if jsonb_typeof(p_save::jsonb)<>'object' or (p_save::jsonb->'max') is distinct from to_jsonb(p_max) then return false; end if;
 -- Explicitly verified correction may lower a poisoned historical max.
 -- The exact original save and original max remain archived.
 update public.parkle2_saves set save=(p_save::jsonb-'pcode'-'pid'-'anaQ'-'identityStamp')::text,
 max_level=p_max,updated_at=now() where pid=p_pid and state='ESTABLISHED' and claim_hold;
 if not found then return false; end if;
 insert into public.parkle2_establish_log(pid,uid,via) values(p_pid,p_uid,'v4:resolved:'||p_case);
 return true;
end $$;
-- After a verified claim, keep the original backup frozen until the client
-- has read and successfully persisted it. An old app cannot clear the hold.
create or replace function public.parkle2_v4_ack_claim(p_pid text,p_code text)
 returns boolean language plpgsql security definer set search_path=public as $$
begin
 if not public.parkle2_v4_write_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if not public.parkle2_v4_bound(p_pid) then return false; end if;
 update public.parkle2_saves set claim_hold=false where pid=p_pid and state='ESTABLISHED' and code=p_code and case when pg_input_is_valid(save,'jsonb') then jsonb_typeof(save::jsonb)='object' else false end;
 return found;
end $$;
create or replace function public.parkle2_v4_is_bound(p_pid text)
 returns boolean language sql stable security definer set search_path=public as $$
 select public.parkle2_v4_bound(p_pid)
$$;

-- Owner enters approved_uid only after independent, documented verification.
-- No interim claim redemption; token + exact approved session required.
create or replace function public.parkle2_claim(p_pid text,p_claim text)
 returns text language plpgsql security definer set search_path=public,extensions as $$
declare cl public.parkle2_claims%rowtype; r public.parkle2_saves%rowtype; c text;
 n text:=public.parkle2_v3_norm(p_claim);
begin
 if not public.parkle2_v4_rate() or p_pid is null or p_pid !~ '^[0-9a-f]{32}$' or n !~ '^[A-HJ-NP-Z2-9]{12}$' then return null; end if;
 perform public.parkle2_v4_lock();
 select * into cl from public.parkle2_claims where pid=p_pid and approved_uid=auth.uid()
 and consumed_at is null and expires_at>now() and claim_hash=encode(digest(n,'sha256'),'hex') for update;
 if not found then return null; end if;
 if not exists(select 1 from public.parkle2_v4_reserved where pid=p_pid) then return null; end if;
 select * into r from public.parkle2_saves where pid=p_pid;
 if exists(select 1 from public.parkle2_bindings where pid=p_pid and uid<>auth.uid()) and not cl.disputed then return null; end if;
 if r.pid is not null then
  insert into public.parkle2_v4_claim_archive(pid,claim_id,raw_save,max_level) values(p_pid,cl.id,r.save,r.max_level);
  insert into public.parkle2_v4_retired values(encode(digest(r.code,'sha256'),'hex')) on conflict do nothing;
  c:=public.parkle2_v4_new_code();
  -- preserve backup data byte-for-byte. Strip outdated credentials on authorized read/client upload.
  update public.parkle2_saves set code=c,state='ESTABLISHED',prev_code=null,prev_code_expires_at=null,
   device=null,device_trusted=false,provisional=false,claim_hold=true where pid=p_pid;
 end if;
 delete from public.parkle2_bindings where pid=p_pid;
 insert into public.parkle2_bindings(pid,uid,via) values(p_pid,auth.uid(),'v4:claim');
 update public.parkle2_claims set consumed_at=now(),consumed_by=auth.uid() where id=cl.id;
 perform public.parkle2_v4_rekey(p_pid);
 insert into public.parkle2_establish_log(pid,uid,via) values(p_pid,auth.uid(),'v4:claim');
 return coalesce(c,'CLAIMED-NO-CODE');
end $$;

-- DBA-only issuance. External independent verification must happen first.
-- The reference is an internal case ID, not a name/secret or evidence blob.
-- Do not expose this helper through any API role.
create or replace function public.parkle2_v4_issue_claim(p_pid text,p_uid uuid,p_case text,p_disputed boolean default false)
 returns text language plpgsql security definer set search_path=public,extensions as $$
declare n text:=''; b bytea;
begin
 perform public.parkle2_v4_lock();
 if p_case is null or p_case !~ '^[A-Za-z0-9_-]{1,64}$' or p_uid is null
 or not exists(select 1 from auth.users where id=p_uid)
 or not exists(select 1 from public.parkle2_v4_reserved where pid=p_pid)
 then raise exception 'invalid verified claim case'; end if;
 b:=gen_random_bytes(12);
 for i in 0..11 loop n:=n||substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',1+get_byte(b,i)%32,1); end loop;
 insert into public.parkle2_claims(pid,claim_hash,expires_at,approved_uid,disputed,issued_via)
 values(p_pid,encode(digest(n,'sha256'),'hex'),now()+interval '7 days',p_uid,p_disputed,p_case);
 insert into public.parkle2_establish_log(pid,uid,via) values(p_pid,p_uid,'v4:issued:'||p_case);
 return n;
end $$;
revoke all on function public.parkle2_v4_issue_claim(text,uuid,text,boolean) from public,anon,authenticated,service_role;

-- Submit only after the fresh-PID registration or verified binding. Preserve
-- production cap/monotonic rules; never mutate or merge another PID's row.
create or replace function public.parkle2_submit(p_pid text,p_name text,p_level integer,
 p_streak integer default null,p_week_levels integer default null,p_week_key text default null)
 returns integer language plpgsql security definer set search_path=public as $$
declare r public.parkle2_leaders%rowtype; nm text:=left(btrim(coalesce(p_name,'')),16);
 lv int:=greatest(1,least(coalesce(p_level,1),100000));
 st int:=greatest(0,least(coalesce(p_streak,0),100000));
 wl int:=greatest(0,least(coalesce(p_week_levels,0),100000));
 wk text:=nullif(btrim(coalesce(p_week_key,'')),'');
 cap int; target_lv int; target_st int; target_wl int;
begin
 if nm='' or not public.parkle2_v4_write_rate() then return null; end if;
 perform public.parkle2_v4_lock();
 if not public.parkle2_v4_register(p_pid) then return null; end if;
 select * into r from public.parkle2_leaders where pid=p_pid;
 if found then
  cap:=10+floor(50*greatest(0,extract(epoch from(now()-coalesce(r.updated_at,now())))/3600))::int;
  target_lv:=greatest(r.level,least(lv,r.level+cap));
  target_st:=greatest(r.streak,least(st,r.streak+least(cap,target_lv-r.level+2)));
  target_wl:=greatest(r.week_levels,least(wl,r.week_levels+cap));
  update public.parkle2_leaders set name=nm,level=target_lv,streak=target_st,week_levels=target_wl,
   week_key=coalesce(wk,r.week_key),updated_at=now() where pid=p_pid;
  perform public.parkle2_v4_rekey(p_pid);
  return target_lv;
 end if;
 -- An orphan or other identity occupying this session's old rank ID must
 -- not block verified ownership of a distinct PID. Do not merge either row.
 target_lv:=least(lv,11); target_st:=least(st,10,target_lv+1); target_wl:=least(wl,10);
 insert into public.parkle2_leaders(id,pid,pid_via,name,level,streak,week_levels,week_key,updated_at)
 values(case when exists(select 1 from public.parkle2_leaders where id=auth.uid()) then gen_random_uuid() else auth.uid() end,p_pid,null,nm,target_lv,target_st,target_wl,coalesce(wk,''),now());
 return target_lv;
end $$;

drop function if exists public.parkle2_set_badge(text,text);
create or replace function public.parkle2_set_badge(p_pid text,p_badge text default null,p_code text default null)
 returns boolean language plpgsql security definer set search_path=public as $$
begin
 if p_badge is not null and p_badge<>'' and p_badge not in ('bus','wheel','flag','light','sign','key','pin','crown','gem','cup','star','flame','comet','shield','wing','medal','bolt','heart','clover','paw','prism') then return false; end if;
 if not public.parkle2_v4_write_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if not public.parkle2_v4_bound(p_pid) then return false; end if;
 update public.parkle2_leaders set badge=nullif(p_badge,'') where pid=p_pid;
 return found;
end $$;
revoke all on function public.parkle2_set_badge(text,text,text) from public, anon, service_role;
grant execute on function public.parkle2_set_badge(text,text,text) to authenticated;

drop function if exists public.parkle2_set_banner(text,text);
create or replace function public.parkle2_set_banner(p_pid text,p_banner text default null,p_code text default null)
 returns boolean language plpgsql security definer set search_path=public as $$
begin
 if p_banner is not null and p_banner<>'' and p_banner not in ('stripe','laurel','checker','wave','peaks','stars','sunset','meadow','candy','honey','blueprint','compass','tread','sakura','tropical','winter','desert','carnival','marble','wood','aurora') then return false; end if;
 if not public.parkle2_v4_write_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if not public.parkle2_v4_bound(p_pid) then return false; end if;
 update public.parkle2_leaders set banner=nullif(p_banner,'') where pid=p_pid;
 return found;
end $$;
revoke all on function public.parkle2_set_banner(text,text,text) from public, anon, service_role;
grant execute on function public.parkle2_set_banner(text,text,text) to authenticated;

drop function if exists public.parkle2_set_color(text,text);
create or replace function public.parkle2_set_color(p_pid text,p_color text default null,p_code text default null)
 returns boolean language plpgsql security definer set search_path=public as $$
begin
 if p_color is not null and p_color<>'' and p_color not in ('crimson','maroon','orange','brown','olive','green','teal','royal','navy','purple','magenta','hotpink','grey','prism') then return false; end if;
 if not public.parkle2_v4_write_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if not public.parkle2_v4_bound(p_pid) then return false; end if;
 update public.parkle2_leaders set color=nullif(p_color,'') where pid=p_pid;
 return found;
end $$;
revoke all on function public.parkle2_set_color(text,text,text) from public, anon, service_role;
grant execute on function public.parkle2_set_color(text,text,text) to authenticated;

drop function if exists public.parkle2_set_border(text,text);
create or replace function public.parkle2_set_border(p_pid text,p_border text,p_code text default null)
 returns boolean language plpgsql security definer set search_path=public as $$
begin
 if p_border is not null and p_border<>'' and p_border not in ('rosewater','matchday','blacktie','stormline','nightdrive','spectrum','evergreen','candycane','holly','frost','yuletide','polarnight','soda','pepper','runway','fireflies','limelight','eclipse','halo') then return false; end if;
 if not public.parkle2_v4_write_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if not public.parkle2_v4_bound(p_pid) then return false; end if;
 update public.parkle2_leaders set name_border=nullif(p_border,'') where pid=p_pid;
 return found;
end $$;
revoke all on function public.parkle2_set_border(text,text,text) from public, anon, service_role;
grant execute on function public.parkle2_set_border(text,text,text) to authenticated;

-- Old clients retain the one-argument border contract only after a
-- positively enrolled v4 binding; no historical session shortcut.
create or replace function public.parkle2_set_border(p_border text)
 returns void language plpgsql security definer set search_path=public as $$
declare target text; n integer;
begin
 select min(l.pid),count(*) into target,n from public.parkle2_leaders l where public.parkle2_v4_bound(l.pid);
 if n<>1 then raise exception 'rank verification required' using errcode='P0002'; end if;
 if target is null or not public.parkle2_set_border(target,p_border,null) then
  raise exception 'rank verification required' using errcode='P0002';
 end if;
end $$;
revoke all on function public.parkle2_set_border(text) from public,anon,service_role;
grant execute on function public.parkle2_set_border(text) to authenticated;

-- Harden analytics without copying proprietary/possibly drifted function bodies.
-- Preserve old result and pagination contracts, but require separately enrolled
-- authenticated UID AND the existing owner key. Enrollment is manual, never PID-based.
do $block$
declare n text; old_n text; result_type text;
begin
 foreach n in array array['parkle2_ana_read','parkle2_player_read'] loop
  old_n:=n||'_v4_private';
  if to_regprocedure('public.'||old_n||'(text,integer,integer)') is null then
   execute format('alter function public.%I(text,integer,integer) rename to %I',n,old_n);
  end if;
  select pg_get_function_result(to_regprocedure('public.'||old_n||'(text,integer,integer)')) into result_type;
  if result_type is null or result_type not like 'TABLE(%' then raise exception 'unexpected analytics result contract'; end if;
  execute format('revoke all on function public.%I(text,integer,integer) from public,anon,authenticated,service_role',old_n);
  execute format($ddl$create or replace function public.%I(p_pid text,p_limit integer default 1000,p_offset integer default 0)
   returns %s language plpgsql stable security definer set search_path=public as $body$
   begin
    if not public.parkle2_v4_session_live() or not exists(select 1 from public.parkle2_v4_admin_sessions where uid=auth.uid())
    then raise exception 'owner sign-in required' using errcode='42501'; end if;
    return query select * from public.%I(p_pid,p_limit,p_offset);
   end $body$$ddl$,n,result_type,old_n);
  execute format('revoke all on function public.%I(text,integer,integer) from public,anon,service_role',n);
  execute format('grant execute on function public.%I(text,integer,integer) to authenticated',n);
 end loop;
end $block$;
revoke all on function public.parkle2_v4_lock(),public.parkle2_v4_bound(text),public.parkle2_v4_register(text),
 public.parkle2_v4_new_code(),public.parkle2_v4_rate(),public.parkle2_v4_quota(text,integer,integer),public.parkle2_v4_write_rate(),public.parkle2_v4_prune_attempts(),public.parkle2_v4_resolve_claim(text,uuid,text,text,integer),public.parkle2_v4_rekey(text),
 public.parkle2_v3_cfg(text),public.parkle2_v3_norm(text),public.parkle2_v3_gen_code(),public.parkle2_v3_claim_supersede()
 from public,anon,authenticated,service_role;
revoke all on function public.parkle2_cloud_put(text,text,text,integer),public.parkle2_cloud_get(text),
 public.parkle2_cloud_device(text),public.parkle2_recover(text,text),public.parkle2_claim(text,text),
 public.parkle2_submit(text,text,integer,integer,integer,text),public.parkle2_v4_my_backup(text)
 from public,anon,service_role;
grant execute on function public.parkle2_cloud_put(text,text,text,integer),public.parkle2_cloud_get(text),
 public.parkle2_cloud_device(text),public.parkle2_recover(text,text),public.parkle2_claim(text,text),
 public.parkle2_submit(text,text,integer,integer,integer,text),public.parkle2_v4_my_backup(text) to authenticated;
-- Device-profile writes must also be bound. Preserve original exact body
-- behind a private function; no public caller can bypass the wrapper.
do $$begin
 if to_regprocedure('public.parkle2_player_touch_v4_private(text,text,text,text,boolean,text,text,text,text,text)') is null then
  alter function public.parkle2_player_touch(text,text,text,text,boolean,text,text,text,text,text) rename to parkle2_player_touch_v4_private;
 end if;
end $$;
revoke all on function public.parkle2_player_touch_v4_private(text,text,text,text,boolean,text,text,text,text,text) from public,anon,authenticated,service_role;
create or replace function public.parkle2_player_touch(p_pid text,p_model text,p_os text,p_browser text,
 p_app boolean,p_lang text,p_tz text,p_src text,p_ref_host text,p_screen text)
 returns boolean language plpgsql security definer set search_path=public as $$
begin
 if not public.parkle2_v4_write_rate() then return false; end if;
 perform public.parkle2_v4_lock();
 if not public.parkle2_v4_register(p_pid) then return false; end if;
 return public.parkle2_player_touch_v4_private(p_pid,p_model,p_os,p_browser,p_app,p_lang,p_tz,p_src,p_ref_host,p_screen);
end $$;
revoke all on function public.parkle2_player_touch(text,text,text,text,boolean,text,text,text,text,text) from public,anon,service_role;
grant execute on function public.parkle2_player_touch(text,text,text,text,boolean,text,text,text,text,text) to authenticated;
revoke all on function public.parkle2_v4_ack_claim(text,text),public.parkle2_v4_is_bound(text),public.parkle2_v4_claim_pending(text) from public,anon,service_role;
grant execute on function public.parkle2_v4_ack_claim(text,text),public.parkle2_v4_is_bound(text),public.parkle2_v4_claim_pending(text) to authenticated;
-- Anonymous analytics is NOT ownership evidence. Sanitize input at ingestion
-- before the original count trigger runs; old malformed rows remain archived.
create or replace function public.parkle2_v4_analytics_sanitize() returns trigger
 language plpgsql security definer set search_path=public as $$
begin
 new.created_at=clock_timestamp();
 if new.pid is not null and new.pid !~ '^[0-9a-f]{32}$' then new.pid=null; new.pname=null; end if;
 if new.booster in ('__proto__','constructor','prototype') then new.booster=null; end if;
 new.pname=left(new.pname,64);
 return new;
end $$;
drop trigger if exists a_parkle2_v4_analytics_sanitize on public.parkle2_analytics;
create trigger a_parkle2_v4_analytics_sanitize before insert on public.parkle2_analytics for each row execute function public.parkle2_v4_analytics_sanitize();
revoke all on function public.parkle2_v4_analytics_sanitize() from public,anon,authenticated,service_role;
-- Remove any explicit column-level DML grants too. Leave SELECT untouched.
revoke all on public.parkle2_players,public.parkle2_owners from public,anon,authenticated,service_role;
revoke select,update,delete,truncate on public.parkle2_analytics from public,anon,authenticated,service_role;
do $$declare g record; begin
 for g in select table_name,column_name,privilege_type,grantee from information_schema.column_privileges
  where table_schema='public' and table_name in ('parkle2_leaders','parkle2_saves','parkle2_players','parkle2_owners','parkle2_analytics')
  and grantee in ('PUBLIC','anon','authenticated','service_role')
  and ((privilege_type in ('INSERT','UPDATE','REFERENCES') and not(table_name='parkle2_analytics' and privilege_type='INSERT')) or (table_name<>'parkle2_leaders' and privilege_type='SELECT'))
 loop
  execute format('revoke %s (%I) on public.%I from %s',g.privilege_type,g.column_name,g.table_name,
   case when g.grantee='PUBLIC' then 'PUBLIC' else quote_ident(g.grantee) end);
 end loop;
end $$;
-- Trigger functions are not public RPCs. Pin the lookup environment of
-- helper functions whose bodies only reference built-in operations.
revoke all on function public.parkle2_analytics_guard(), public.parkle2_leader_never_lower() from public,anon,authenticated,service_role;
alter function public.parkle2_leader_never_lower() set search_path = pg_catalog;
alter function public.parkle2_v3_norm(text) set search_path = pg_catalog;
update public.parkle2_v4_release set enabled=true;
commit;
