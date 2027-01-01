-- auth_emulation.sql -- Supabase-auth emulation for local PG17 + PostgREST tests.
-- Idempotent. Apply as superuser (postgres) AFTER initdb, BEFORE/alongside suite schemas.
-- Mirrors production facts in ../production-definitions/schema-facts.md (retrieved 2026-12-30).
-- NO production contact; all passwords/secrets are local-test-only.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- roles
-- Supabase model: PostgREST connects as `authenticator` (LOGIN, NOINHERIT)
-- and SET ROLEs to `anon` / `authenticated` per the JWT `role` claim
-- (or db-anon-role when no JWT). Those target roles are NOLOGIN.
do $$ begin
  if not exists (select from pg_roles where rolname='anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select from pg_roles where rolname='authenticated') then
    create role authenticated nologin noinherit;
  end if;
  if not exists (select from pg_roles where rolname='service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
  if not exists (select from pg_roles where rolname='authenticator') then
    create role authenticator login noinherit password 'test_authenticator_pw';
  else
    alter role authenticator login noinherit password 'test_authenticator_pw';
  end if;
end $$;
grant anon, authenticated, service_role to authenticator;

-- ---------------------------------------------------------------- auth schema
create schema if not exists auth;
grant usage on schema auth to anon, authenticated, service_role, authenticator;

create table if not exists auth.users (
  id    uuid primary key,
  email text
);
-- Supabase's real auth.users is not readable by anon/authenticated.
revoke all on auth.users from public, anon, authenticated;
grant select, insert, update, delete on auth.users to service_role;

-- ---------------------------------------------------------------- auth.uid() / auth.role() / auth.jwt()
-- Faithful to Supabase: claims come from PostgREST GUCs.
-- PostgREST sets request.jwt.claims (whole JSON) and request.jwt.claim.<key>
-- per claim. Supabase auth.uid() reads claim 'sub'; auth.role() reads 'role'.
-- Fallback order used here (and by Supabase's helper):
--   1. request.jwt.claim.sub / .role   (singular, PostgREST >= v10 per-claim GUC)
--   2. request.jwt.claims ->> 'sub' / 'role'  (whole-claims JSON GUC)
-- Missing/invalid claims yield NULL, never an error (anon case).
create or replace function auth.jwt() returns jsonb
language plpgsql stable as $$
declare v text;
begin
  begin
    v := current_setting('request.jwt.claims', true);
    if v is null or v = '' then return null; end if;
    return v::jsonb;
  exception when others then return null;
  end;
end $$;

create or replace function auth.uid() returns uuid
language plpgsql stable as $$
declare v text;
begin
  v := nullif(current_setting('request.jwt.claim.sub', true), '');
  if v is null then
    v := nullif(auth.jwt() ->> 'sub', '');
  end if;
  if v is null then return null; end if;
  begin return v::uuid;
  exception when others then return null;
  end;
end $$;

create or replace function auth.role() returns text
language plpgsql stable as $$
declare v text;
begin
  v := nullif(current_setting('request.jwt.claim.role', true), '');
  if v is null then
    v := nullif(auth.jwt() ->> 'role', '');
  end if;
  return v;
end $$;

create or replace function auth.email() returns text
language plpgsql stable as $$
declare v text;
begin
  v := nullif(current_setting('request.jwt.claim.email', true), '');
  if v is null then v := nullif(auth.jwt() ->> 'email', ''); end if;
  return v;
end $$;

grant execute on function auth.uid(), auth.role(), auth.jwt(), auth.email()
  to anon, authenticated, service_role, public;

-- ---------------------------------------------------------------- public schema access (Supabase defaults)
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- ---------------------------------------------------------------- production tables (schema-facts.md)
-- parkle2_leaders: id uuid PK default auth.uid(), FK -> auth.users(id) ON DELETE CASCADE,
-- checks/indexes exactly as in schema-facts.md.
create table if not exists public.parkle2_leaders (
  id          uuid primary key default auth.uid(),
  name        text not null check (char_length(name) >= 1 and char_length(name) <= 16),
  level       integer not null check (level >= 1 and level <= 100000),
  updated_at  timestamptz not null default now(),
  pid         text,
  streak      integer not null default 0 check (streak >= 0 and streak <= 100000),
  week_levels integer not null default 0 check (week_levels >= 0 and week_levels <= 100000),
  week_key    text not null default ''::text,
  badge       text,
  color       text,
  banner      text,
  name_border text check (name_border = any (array['stormline','rosewater','matchday','blacktie','nightdrive','spectrum','evergreen','candycane','holly','frost','yuletide','polarnight','soda','pepper','runway','fireflies','limelight','eclipse','halo']::text[])),
  constraint parkle2_leaders_id_fkey foreign key (id) references auth.users(id) on delete cascade
);
create unique index if not exists parkle2_leaders_pid_uniq on public.parkle2_leaders(pid);
create index if not exists parkle2_leaders_rank on public.parkle2_leaders(level desc, updated_at);
create index if not exists parkle2_leaders_week_idx on public.parkle2_leaders(week_key, week_levels desc);

create table if not exists public.parkle2_saves (
  pid        text primary key check (pid ~ '^[0-9a-f]{32}$'),
  code       text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  device     text check (device is null or device ~ '^[0-9a-f]{64}$'),
  max_level  integer not null default 1 check (max_level >= 1 and max_level <= 100000),
  save       text not null check (char_length(save) <= 400000),
  updated_at timestamptz not null default now()
);
create index if not exists parkle2_saves_device on public.parkle2_saves(device);

-- RLS + ACLs, exactly as schema-facts.md:
--  * RLS ENABLED (not FORCED) on both tables.
--  * leaders policies: public SELECT (anon+authenticated, qual true);
--    INSERT/UPDATE own row (authenticated, auth.uid() = id).
--  * saves: NO policies.
--  * Table ACL: leaders anon=SELECT, authenticated=SELECT only (no DML grants;
--    production writes go through SECURITY DEFINER RPCs). saves: no DML for
--    anon/authenticated/service_role (their relacl entries are only
--    TRUNCATE/REFERENCES/TRIGGER/MAINTAIN, which are not DML).
alter table public.parkle2_leaders enable row level security;
alter table public.parkle2_saves   enable row level security;
revoke all on public.parkle2_leaders, public.parkle2_saves from public, anon, authenticated, service_role;
grant select on public.parkle2_leaders to anon, authenticated;
-- service_role in production holds no DML on either table either; it is
-- intentionally granted nothing here beyond the non-DML defaults it already has.

drop policy if exists "parkle2 board is public" on public.parkle2_leaders;
create policy "parkle2 board is public" on public.parkle2_leaders
  for select to anon, authenticated using (true);
drop policy if exists "parkle2 players add own row" on public.parkle2_leaders;
create policy "parkle2 players add own row" on public.parkle2_leaders
  for insert to authenticated with check (auth.uid() = id);
drop policy if exists "parkle2 players update own row" on public.parkle2_leaders;
create policy "parkle2 players update own row" on public.parkle2_leaders
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
-- parkle2_saves deliberately has no policies.
