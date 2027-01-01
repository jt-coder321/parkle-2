-- SECURITY-PRESERVING FORWARD-REPAIR FREEZE. Review, do not apply automatically.
-- No code/binding/claim/audit restoration or deletion. No legacy grant restore.
begin;
do $$begin
 if to_regclass('public.parkle2_v4_release') is null then raise exception 'v4 is not installed'; end if;
 perform pg_advisory_xact_lock(82402,4);
end $$;
update public.parkle2_v4_release set enabled=false;
revoke execute on function public.parkle2_cloud_put(text,text,text,integer),
 public.parkle2_cloud_get(text),public.parkle2_cloud_device(text),public.parkle2_recover(text,text),
 public.parkle2_claim(text,text),public.parkle2_submit(text,text,integer,integer,integer,text),
 public.parkle2_v4_my_backup(text),public.parkle2_v4_is_bound(text),public.parkle2_v4_claim_pending(text),public.parkle2_v4_my_identities(),public.parkle2_v4_ack_claim(text,text),
 public.parkle2_set_badge(text,text,text),public.parkle2_set_color(text,text,text),
 public.parkle2_set_banner(text,text,text),public.parkle2_set_border(text,text,text),public.parkle2_set_border(text),
 public.parkle2_player_touch(text,text,text,text,boolean,text,text,text,text,text)
 from public,anon,authenticated,service_role;
commit;
