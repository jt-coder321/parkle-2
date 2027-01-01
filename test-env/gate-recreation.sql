-- =====================================================================
-- gate-recreation.sql -- faithful local recreation of the production
-- owner gate, for testing parkle2_owner_signin.sql. NO production
-- contact. Function bodies marked VERBATIM were retrieved from
-- production (project gnlpbhihamjplrsmkrdt) on 2026-12-31 through the
-- read-only connector and are reproduced exactly, including
-- SECURITY DEFINER, search_path config and ACL shape. The two
-- *_v4_private readers are STUBS returning one marker row; their
-- TABLE signatures match production (pg_get_function_result).
-- =====================================================================

-- auth.sessions: Supabase's session table (auth_emulation.sql has users).
create table if not exists auth.sessions (
  id         uuid primary key,
  user_id    uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
revoke all on auth.sessions from public, anon, authenticated;
grant select, insert, update, delete on auth.sessions to service_role;

-- ------------------------------------------------------------ tables
-- Production shapes (information_schema / pg_constraint, 2026-12-31):
-- owners(pid text PK, note text, added_at timestamptz), RLS on.
-- admin_sessions(uid uuid PK), RLS on. attempts(session_key text PK,
-- fails int, window_start timestamptz, cooldown_until timestamptz),
-- RLS on. No policies and no DML grants for anon/authenticated:
-- everything goes through SECURITY DEFINER functions.
create table if not exists public.parkle2_owners (
  pid      text primary key,
  note     text,
  added_at timestamptz not null default now()
);
create table if not exists public.parkle2_v4_admin_sessions (
  uid uuid primary key
);
create table if not exists public.parkle2_attempts (
  session_key    text primary key,
  fails          integer not null default 0,
  window_start   timestamptz not null default now(),
  cooldown_until timestamptz
);
alter table public.parkle2_owners enable row level security;
alter table public.parkle2_v4_admin_sessions enable row level security;
alter table public.parkle2_attempts enable row level security;
revoke all on public.parkle2_owners, public.parkle2_v4_admin_sessions, public.parkle2_attempts
  from public, anon, authenticated, service_role;

-- ------------------------------------------------- VERBATIM: session_live
create or replace function public.parkle2_v4_session_live()
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare u uuid; sid text;
begin
 u:=auth.uid();
 sid:=nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'session_id';
 if u is null or sid is null or not pg_input_is_valid(sid,'uuid') then return false; end if;
 return exists(select 1 from auth.sessions s join auth.users a on a.id=s.user_id
   where s.id=sid::uuid and s.user_id=u);
end $$;
revoke all on function public.parkle2_v4_session_live() from public;

-- ------------------------------------------------------- VERBATIM: quota
create or replace function public.parkle2_v4_quota(p_kind text, p_limit integer, p_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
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
revoke all on function public.parkle2_v4_quota(text, integer, integer) from public;

-- ------------------------------------------------------------ STUB privates
create or replace function public.parkle2_ana_read_v4_private(p_pid text, p_limit integer, p_offset integer)
returns table(level integer, event text, booster text, moves bigint, sec bigint,
              count bigint, amount bigint, pid text, pname text, created_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
 return query select 231, 'session', null::text, 1::bigint, 60::bigint, 1::bigint,
                     0::bigint, 'stubpid00000000000000000000ab', 'Stub', now()
              limit greatest(p_limit, 0) offset greatest(p_offset, 0);
end $$;
revoke all on function public.parkle2_ana_read_v4_private(text, integer, integer) from public;

create or replace function public.parkle2_player_read_v4_private(p_pid text, p_limit integer, p_offset integer)
returns table(pid text, first_seen timestamptz, last_active timestamptz, model text,
              os text, browser text, app boolean, lang text, tz text, src text,
              ref_host text, screen text)
language plpgsql
security definer
set search_path = public
as $$
begin
 return query select 'stubpid00000000000000000000ab', now(), now(), 'TestPhone',
                     'Android', 'Chrome', true, 'en', 'UTC', 'test', 'localhost', '412x915'
              limit greatest(p_limit, 0) offset greatest(p_offset, 0);
end $$;
revoke all on function public.parkle2_player_read_v4_private(text, integer, integer) from public;

-- ------------------------------------------------- VERBATIM: the two readers
create or replace function public.parkle2_ana_read(p_pid text, p_limit integer, p_offset integer)
returns table(level integer, event text, booster text, moves bigint, sec bigint,
              count bigint, amount bigint, pid text, pname text, created_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
   begin
    if not public.parkle2_v4_session_live() or not exists(select 1 from public.parkle2_v4_admin_sessions where uid=auth.uid())
    then raise exception 'owner sign-in required' using errcode='42501'; end if;
    return query select * from public.parkle2_ana_read_v4_private(p_pid,p_limit,p_offset);
   end $$;
revoke all on function public.parkle2_ana_read(text, integer, integer) from public;
grant execute on function public.parkle2_ana_read(text, integer, integer) to authenticated;

create or replace function public.parkle2_player_read(p_pid text, p_limit integer, p_offset integer)
returns table(pid text, first_seen timestamptz, last_active timestamptz, model text,
              os text, browser text, app boolean, lang text, tz text, src text,
              ref_host text, screen text)
language plpgsql
security definer
set search_path = public
as $$
   begin
    if not public.parkle2_v4_session_live() or not exists(select 1 from public.parkle2_v4_admin_sessions where uid=auth.uid())
    then raise exception 'owner sign-in required' using errcode='42501'; end if;
    return query select * from public.parkle2_player_read_v4_private(p_pid,p_limit,p_offset);
   end $$;
revoke all on function public.parkle2_player_read(text, integer, integer) from public;
grant execute on function public.parkle2_player_read(text, integer, integer) to authenticated;
