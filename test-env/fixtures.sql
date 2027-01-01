-- fixtures.sql -- test identities for the analytics hardening suite.
-- A: established player, pid bound to the session (parkle2_bindings).
-- B: signed-in user with NO player binding.
-- C: a second established player (spoof target).
-- O: the owner (parkle2_owners + parkle2_v4_admin_sessions).
-- Session ids follow the runner convention: "a" || uid[2:].
begin;

insert into auth.users(id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local'),
  ('33333333-3333-3333-3333-333333333333', 'c@test.local'),
  ('44444444-4444-4444-4444-444444444444', 'o@test.local')
on conflict (id) do nothing;

insert into auth.sessions(id, user_id) values
  ('a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111'),
  ('a2222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222'),
  ('a3333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333'),
  ('a4444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444')
on conflict (id) do nothing;

insert into public.parkle2_v4_release(id, enabled) values (true, true)
on conflict (id) do update set enabled = true;

insert into public.parkle2_bindings(pid, uid, via) values
  ('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'test'),
  ('cccccccccccccccccccccccccccccccc', '33333333-3333-3333-3333-333333333333', 'test')
on conflict do nothing;

insert into public.parkle2_leaders(id, name, level, pid) values
  ('11111111-1111-1111-1111-111111111111', 'Tester', 230, 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'),
  ('33333333-3333-3333-3333-333333333333', 'Carl',    68, 'cccccccccccccccccccccccccccccccc')
on conflict (id) do nothing;

insert into public.parkle2_owners(pid, note) values
  ('eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', 'test owner')
on conflict (pid) do nothing;

insert into public.parkle2_v4_admin_sessions(uid) values
  ('44444444-4444-4444-4444-444444444444')
on conflict (uid) do nothing;

commit;
