-- =====================================================================
-- parkle2_owner_signin.sql -- durable owner sign-in for the Data page.
--
-- PROBLEM: parkle2_ana_read / parkle2_player_read gate on a row in
-- parkle2_v4_admin_sessions for auth.uid(), but no database function
-- inserts into that table, so no device can ever pass the gate; the
-- owner had to be seeded by hand-written SQL, and every anonymous-uid
-- rotation locked him out again.
--
-- FIX: one SECURITY DEFINER RPC, parkle2_v4_owner_signin(p_key text),
-- in the v4 style (boolean result, false on every ordinary failure):
-- the signed-in caller presents the owner key; on an exact match with
-- the registered credential in parkle2_owners, the caller's current
-- auth.uid() is enrolled into parkle2_v4_admin_sessions. The key is
-- only ever compared -- never stored anywhere new, logged, or returned.
--
-- THROTTLE: every call first passes parkle2_v4_quota('owner-signin',
-- 10, 600) -- at most 10 attempts per uid per 10 minutes, counted in
-- parkle2_attempts, successes included. The real brute-force barrier
-- is the key itself (128-bit random hex); the quota is per-uid
-- defense-in-depth in the v4 convention. A global lockout was rejected
-- on purpose: it would let a stranger lock the owner out at will.
--
-- Idempotent: CREATE OR REPLACE + REVOKE/GRANT; safe to re-run.
-- Apply in the Supabase SQL Editor (project parkle). See DEPLOYMENT.md.
-- =====================================================================

create or replace function public.parkle2_v4_owner_signin(p_key text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare k text;
begin
  -- A live session is required, the same condition the readers enforce;
  -- without one there is no uid to enroll and nothing is written.
  if auth.uid() is null or not public.parkle2_v4_session_live() then
    return false;
  end if;
  -- Throttle before any key work; the attempt is recorded either way.
  if not public.parkle2_v4_quota('owner-signin', 10, 600) then
    return false;
  end if;
  k := lower(trim(coalesce(p_key, '')));
  if k !~ '^[0-9a-f]{32}$' then return false; end if;
  -- Exact match against the registered owner credential. The single
  -- parkle2_owners row holds the owner key in its pid column (added
  -- 2026-12-30, note 'J — primary device (owner key)').
  if not exists (select 1 from public.parkle2_owners where pid = k) then
    return false;
  end if;
  insert into public.parkle2_v4_admin_sessions(uid)
  values (auth.uid())
  on conflict (uid) do nothing;
  return true;
end $$;

-- Client entry point, same grant shape as parkle2_ana_read:
-- authenticated only (the game always holds an anonymous session
-- before it can call anything owner-gated), never PUBLIC. The revoke
-- names anon and service_role explicitly: Supabase default privileges
-- auto-grant EXECUTE on new functions to all three roles, and the v4
-- functions carry postgres-only ACLs because their authors revoked
-- those defaults -- a bare REVOKE FROM PUBLIC is not enough.
revoke all on function public.parkle2_v4_owner_signin(text) from public, anon, service_role;
grant execute on function public.parkle2_v4_owner_signin(text) to authenticated;
