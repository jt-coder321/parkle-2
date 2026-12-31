-- Disposable staging database only, with two dedicated test users.
-- psql -v owner_uid=... -v viewer_uid=... -v ON_ERROR_STOP=1 -f ...
begin;
select set_config('test.owner', :'owner_uid',true),set_config('test.viewer', :'viewer_uid',true);
do $test$
declare a uuid:=current_setting('test.owner')::uuid; b uuid:=current_setting('test.viewer')::uuid;
 k text:=replace(gen_random_uuid()::text,'-',''); frame text; recovery text;
begin
 if a=b or exists(select from public.parkle2_leaders where id in (a,b)) then raise exception 'need two unused identities'; end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.parkle2_submit(k,'Frame QA',2);
 recovery:=public.parkle2_cloud_put(k,null,'{}',2);
 foreach frame in array array['rosewater','matchday','blacktie','stormline','nightdrive','spectrum','evergreen','candycane','holly','frost','yuletide','polarnight','soda','pepper','runway','fireflies','limelight','eclipse','halo'] loop
  if public.parkle2_set_border(k,frame) is not true then raise exception 'rejected %',frame; end if;
  if
    (select name_border from public.parkle2_leaders where pid=k) is distinct from frame then raise exception 'failed %',frame; end if;
 end loop;
 begin
  perform public.parkle2_set_border(k,'bogus');
  raise exception 'invalid accepted';
 exception when raise_exception then if sqlerrm<>'bad border' then raise; end if; end;
 perform public.parkle2_set_border('stormline');
 perform set_config('request.jwt.claim.sub',b::text,true);
 if public.parkle2_set_border(k,'halo') or public.parkle2_set_banner(k,'stripe')
  or public.parkle2_set_badge(k,'bus') or public.parkle2_set_color(k,'crimson') then raise exception 'cross-account write'; end if;
 begin
  perform public.parkle2_cloud_put(k,null,'{}',3);
  raise exception 'backup write accepted';
 exception when insufficient_privilege then null; end;
 if (select name_border from public.parkle2_leaders where pid=k) is distinct from 'stormline' then raise exception 'unexpected frame'; end if;
 perform public.parkle2_cloud_put(k,null,json_build_object('pcode',recovery)::text,2);
 if public.parkle2_set_border(k,null) is not true then raise exception 'recovery failed'; end if;
end $test$;
rollback;
