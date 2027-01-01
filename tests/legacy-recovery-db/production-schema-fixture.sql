-- Local-only production-catalogue reproduction. No player rows, tokens, or secrets.
BEGIN;
CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS; CREATE ROLE authenticator LOGIN NOINHERIT; GRANT anon,authenticated,service_role TO authenticator;
REVOKE CREATE ON SCHEMA public FROM PUBLIC; GRANT USAGE ON SCHEMA public TO anon,authenticated,service_role;
CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY); CREATE TABLE auth.sessions(id uuid PRIMARY KEY,user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE); GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role;
CREATE SCHEMA extensions; CREATE EXTENSION pgcrypto WITH SCHEMA extensions; GRANT USAGE ON SCHEMA extensions TO anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION auth.uid()
 RETURNS uuid
 LANGUAGE sql
 STABLE
AS $function$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$function$
;
CREATE OR REPLACE FUNCTION auth.role()
 RETURNS text
 LANGUAGE sql
 STABLE
AS $function$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  )::text
$function$
;
GRANT EXECUTE ON FUNCTION auth.uid(),auth.role() TO anon,authenticated,service_role;
CREATE TABLE public."parkle2_analytics"(
  "id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "level" integer NOT NULL,
  "event" text NOT NULL,
  "booster" text,
  "version" text,
  "moves" integer DEFAULT 0 NOT NULL,
  "sec" integer DEFAULT 0 NOT NULL,
  "count" integer DEFAULT 1 NOT NULL,
  "amount" bigint,
  "pid" text,
  "pname" text,
  CONSTRAINT "parkle2_analytics_booster_check" CHECK (((booster IS NULL) OR (booster ~ '^[a-z0-9_+:-]{1,40}$'::text))),
  CONSTRAINT "parkle2_analytics_count_check" CHECK (((count >= 1) AND (count <= 10000))),
  CONSTRAINT "parkle2_analytics_event_check" CHECK ((event = ANY (ARRAY['start'::text, 'win'::text, 'dead_end'::text, 'restart'::text, 'booster'::text, 'first_clear'::text, 'rescue'::text, 'unlock'::text, 'restore'::text, 'session'::text, 'settings'::text, 'shop_open'::text, 'shop_view'::text, 'spin'::text, 'bonus_offer'::text, 'bonus_claim'::text, 'relief_offer'::text, 'relief_take'::text, 'coin_earn'::text, 'coin_spend'::text, 'error'::text]))),
  CONSTRAINT "parkle2_analytics_level_check" CHECK (((level >= 0) AND (level <= 1000))),
  CONSTRAINT "parkle2_analytics_moves_check" CHECK (((moves >= 0) AND (moves <= 10000))),
  CONSTRAINT "parkle2_analytics_pkey" PRIMARY KEY (id),
  CONSTRAINT "parkle2_analytics_sec_check" CHECK (((sec >= 0) AND (sec <= 86400))),
  CONSTRAINT "parkle2_analytics_version_check" CHECK (((version IS NULL) OR (length(version) <= 16)))
);
ALTER TABLE public."parkle2_analytics" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."parkle2_analytics" FROM PUBLIC,anon,authenticated,service_role;
GRANT INSERT,MAINTAIN ON TABLE public."parkle2_analytics" TO "anon";
GRANT INSERT,MAINTAIN ON TABLE public."parkle2_analytics" TO "authenticated";
GRANT TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ON TABLE public."parkle2_analytics" TO "service_role";
CREATE POLICY "anyone can add anonymous analytics" ON public."parkle2_analytics" AS PERMISSIVE FOR INSERT TO "anon","authenticated" WITH CHECK (true);
CREATE POLICY "anyone can read anonymous analytics" ON public."parkle2_analytics" AS PERMISSIVE FOR SELECT TO "anon","authenticated" USING (true);
CREATE TABLE public."parkle2_leaders"(
  "id" uuid DEFAULT auth.uid() NOT NULL,
  "name" text NOT NULL,
  "level" integer NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "pid" text,
  "streak" integer DEFAULT 0 NOT NULL,
  "week_levels" integer DEFAULT 0 NOT NULL,
  "week_key" text DEFAULT ''::text NOT NULL,
  "badge" text,
  "color" text,
  "banner" text,
  "name_border" text,
  CONSTRAINT "parkle2_leaders_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT "parkle2_leaders_level_check" CHECK (((level >= 1) AND (level <= 100000))),
  CONSTRAINT "parkle2_leaders_name_border_check" CHECK ((name_border = ANY (ARRAY['stormline'::text, 'rosewater'::text, 'matchday'::text, 'blacktie'::text, 'nightdrive'::text, 'spectrum'::text, 'evergreen'::text, 'candycane'::text, 'holly'::text, 'frost'::text, 'yuletide'::text, 'polarnight'::text, 'soda'::text, 'pepper'::text, 'runway'::text, 'fireflies'::text, 'limelight'::text, 'eclipse'::text, 'halo'::text]))),
  CONSTRAINT "parkle2_leaders_name_check" CHECK (((char_length(name) >= 1) AND (char_length(name) <= 16))),
  CONSTRAINT "parkle2_leaders_pkey" PRIMARY KEY (id),
  CONSTRAINT "parkle2_leaders_streak_check" CHECK (((streak >= 0) AND (streak <= 100000))),
  CONSTRAINT "parkle2_leaders_week_levels_check" CHECK (((week_levels >= 0) AND (week_levels <= 100000)))
);
CREATE INDEX parkle2_leaders_rank ON public.parkle2_leaders USING btree (level DESC, updated_at);
CREATE UNIQUE INDEX parkle2_leaders_pid_uniq ON public.parkle2_leaders USING btree (pid);
CREATE INDEX parkle2_leaders_week_idx ON public.parkle2_leaders USING btree (week_key, week_levels DESC);
ALTER TABLE public."parkle2_leaders" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."parkle2_leaders" FROM PUBLIC,anon,authenticated,service_role;
GRANT TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ON TABLE public."parkle2_leaders" TO "service_role";
GRANT SELECT ON TABLE public."parkle2_leaders" TO "anon";
GRANT SELECT ON TABLE public."parkle2_leaders" TO "authenticated";
CREATE POLICY "parkle2 board is public" ON public."parkle2_leaders" AS PERMISSIVE FOR SELECT TO "anon","authenticated" USING (true);
CREATE POLICY "parkle2 players add own row" ON public."parkle2_leaders" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((( SELECT auth.uid() AS uid) = id));
CREATE POLICY "parkle2 players update own row" ON public."parkle2_leaders" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((( SELECT auth.uid() AS uid) = id)) WITH CHECK ((( SELECT auth.uid() AS uid) = id));
CREATE TABLE public."parkle2_owners"(
  "pid" text NOT NULL,
  "note" text,
  "added_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "parkle2_owners_pkey" PRIMARY KEY (pid)
);
ALTER TABLE public."parkle2_owners" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."parkle2_owners" FROM PUBLIC,anon,authenticated,service_role;
GRANT TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ON TABLE public."parkle2_owners" TO "service_role";
CREATE TABLE public."parkle2_players"(
  "pid" text NOT NULL,
  "first_seen" timestamp with time zone DEFAULT now() NOT NULL,
  "last_active" timestamp with time zone DEFAULT now() NOT NULL,
  "model" text,
  "os" text,
  "browser" text,
  "app" boolean,
  "lang" text,
  "tz" text,
  "src" text,
  "ref_host" text,
  "screen" text,
  CONSTRAINT "parkle2_players_pkey" PRIMARY KEY (pid)
);
ALTER TABLE public."parkle2_players" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."parkle2_players" FROM PUBLIC,anon,authenticated,service_role;
GRANT TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ON TABLE public."parkle2_players" TO "service_role";
CREATE TABLE public."parkle2_saves"(
  "pid" text NOT NULL,
  "code" text NOT NULL,
  "device" text,
  "max_level" integer DEFAULT 1 NOT NULL,
  "save" text NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "parkle2_saves_code_check" CHECK ((code ~ '^[A-HJ-NP-Z2-9]{8}$'::text)),
  CONSTRAINT "parkle2_saves_code_key" UNIQUE (code),
  CONSTRAINT "parkle2_saves_device_check" CHECK (((device IS NULL) OR (device ~ '^[0-9a-f]{64}$'::text))),
  CONSTRAINT "parkle2_saves_max_level_check" CHECK (((max_level >= 1) AND (max_level <= 100000))),
  CONSTRAINT "parkle2_saves_pid_check" CHECK ((pid ~ '^[0-9a-f]{32}$'::text)),
  CONSTRAINT "parkle2_saves_pkey" PRIMARY KEY (pid),
  CONSTRAINT "parkle2_saves_save_check" CHECK ((char_length(save) <= 400000))
);
CREATE INDEX parkle2_saves_device ON public.parkle2_saves USING btree (device);
ALTER TABLE public."parkle2_saves" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."parkle2_saves" FROM PUBLIC,anon,authenticated,service_role;
GRANT TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ON TABLE public."parkle2_saves" TO "anon";
GRANT TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ON TABLE public."parkle2_saves" TO "authenticated";
GRANT TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ON TABLE public."parkle2_saves" TO "service_role";
CREATE OR REPLACE FUNCTION public.parkle2_ana_read(p_pid text, p_limit integer DEFAULT 1000, p_offset integer DEFAULT 0)
 RETURNS TABLE(level integer, event text, booster text, moves bigint, sec bigint, count bigint, amount bigint, pid text, pname text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_pid is null or not exists (
    select 1 from public.parkle2_owners o where o.pid = p_pid
  ) then
    raise exception 'owner sign-in required'
      using errcode = '42501';
  end if;
  return query
    select a.level, a.event, a.booster, a.moves::bigint, a.sec::bigint, a.count::bigint, a.amount, a.pid, a.pname, a.created_at
    from public.parkle2_analytics a
    order by a.created_at asc, a.id asc
    limit greatest(1, least(coalesce(p_limit, 1000), 1000))
    offset greatest(0, coalesce(p_offset, 0));
end $function$;
REVOKE ALL ON FUNCTION public.parkle2_ana_read(text,integer,integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.parkle2_ana_read(text,integer,integer) TO "anon";
GRANT EXECUTE ON FUNCTION public.parkle2_ana_read(text,integer,integer) TO "authenticated";
CREATE OR REPLACE FUNCTION public.parkle2_analytics_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if length(coalesce(new.pid,'')) > 64 or length(coalesce(new.pname,'')) > 64 then
      raise exception 'pid/pname too long';
        end if;
          if new.amount is not null and new.amount < 0 then
              raise exception 'amount must not be negative';
                end if;
                  if new.event = 'coin_earn' and new.amount is not null and new.amount > 5000 then
                      raise exception 'coin_earn amount too large';
                        elsif new.event = 'coin_spend' and new.amount is not null and new.amount > 20000 then
                            raise exception 'coin_spend amount too large';
                              elsif new.event = 'spin' and new.amount is not null and new.amount > 1000 then
                                  raise exception 'spin amount too large';
                                    elsif new.event = 'session' and new.amount is not null and new.amount > 1000000 then
                                        raise exception 'session amount too large';
                                          elsif new.event not in ('coin_earn','coin_spend','spin','session') and new.amount is not null and new.amount > 100000 then
                                              raise exception 'amount too large';
                                                end if;
                                                  if new.pid is not null and (select count(*) from public.parkle2_analytics where pid = new.pid and created_at > now() - interval '10 minutes') > 300 then
                                                      raise exception 'too many events for this pid in the last 10 minutes';
                                                        end if;
                                                          return new;
                                                          end;
                                                          $function$;
CREATE OR REPLACE FUNCTION public.parkle2_cloud_device(p_device text)
 RETURNS TABLE(pid text, max_level integer, save text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select s.pid, s.max_level, s.save from parkle2_saves s
  where p_device ~ '^[0-9a-f]{64}$' and s.device = p_device order by s.max_level desc, s.updated_at desc limit 1;
$function$;
REVOKE ALL ON FUNCTION public.parkle2_cloud_device(text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.parkle2_cloud_device(text) TO "authenticated";
CREATE OR REPLACE FUNCTION public.parkle2_cloud_get(p_code text)
 RETURNS TABLE(pid text, max_level integer, save text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select s.pid, s.max_level, s.save from parkle2_saves s
  where s.code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) limit 1;
$function$;
REVOKE ALL ON FUNCTION public.parkle2_cloud_get(text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.parkle2_cloud_get(text) TO "authenticated";
CREATE OR REPLACE FUNCTION public.parkle2_cloud_put(p_pid text, p_device text, p_save text, p_max integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c text; m integer := greatest(1, least(coalesce(p_max, 1), 100000)); tries integer := 0;
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then raise exception 'bad player key'; end if;
  if p_device is not null and p_device !~ '^[0-9a-f]{64}$' then p_device := null; end if;
  if p_save is null or char_length(p_save) > 400000 or left(p_save, 1) <> '{' then raise exception 'bad save'; end if;
  select code into c from parkle2_saves where pid = p_pid;
  if found then
    update parkle2_saves
      set save = case when m >= max_level then p_save else save end,
          max_level = greatest(max_level, m),
          device = coalesce(p_device, device),
          updated_at = now()
      where pid = p_pid;
    return c;
  end if;
  loop
    c := '';
    for i in 1..8 loop c := c || substr(alphabet, 1 + floor(random() * 32)::int, 1); end loop;
    begin
      insert into parkle2_saves(pid, code, device, max_level, save) values (p_pid, c, p_device, m, p_save);
      return c;
    exception when unique_violation then
      tries := tries + 1; if tries > 5 then raise; end if;
    end;
  end loop;
end $function$;
REVOKE ALL ON FUNCTION public.parkle2_cloud_put(text,text,text,integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.parkle2_cloud_put(text,text,text,integer) TO "authenticated";
CREATE OR REPLACE FUNCTION public.parkle2_leader_never_lower()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
                begin
                  if new.level < old.level then new.level := old.level; end if;
                    if new.streak < old.streak then new.streak := old.streak; end if;
                      if new.week_key < old.week_key then
                          new.week_key := old.week_key;
                              new.week_levels := old.week_levels;
                                elsif new.week_key = old.week_key and new.week_levels < old.week_levels then
                                    new.week_levels := old.week_levels;
                                      end if;
                                        new.updated_at := now();
                                          return new;
                                          end $function$;
CREATE OR REPLACE FUNCTION public.parkle2_player_read(p_pid text, p_limit integer DEFAULT 1000, p_offset integer DEFAULT 0)
 RETURNS TABLE(pid text, first_seen timestamp with time zone, last_active timestamp with time zone, model text, os text, browser text, app boolean, lang text, tz text, src text, ref_host text, screen text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ begin if p_pid is null or not exists (select 1 from public.parkle2_owners o where o.pid = p_pid) then raise exception 'owner sign-in required' using errcode = '42501'; end if; return query select pl.pid, pl.first_seen, pl.last_active, pl.model, pl.os, pl.browser, pl.app, pl.lang, pl.tz, pl.src, pl.ref_host, pl.screen from public.parkle2_players pl order by pl.last_active desc limit greatest(1, least(coalesce(p_limit, 1000), 1000)) offset greatest(0, coalesce(p_offset, 0)); end $function$;
REVOKE ALL ON FUNCTION public.parkle2_player_read(text,integer,integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.parkle2_player_read(text,integer,integer) TO "anon";
GRANT EXECUTE ON FUNCTION public.parkle2_player_read(text,integer,integer) TO "authenticated";
CREATE OR REPLACE FUNCTION public.parkle2_player_touch(p_pid text, p_model text, p_os text, p_browser text, p_app boolean, p_lang text, p_tz text, p_src text, p_ref_host text, p_screen text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ begin if p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then raise exception 'bad pid' using errcode = '22023'; end if; if p_src is not null and p_src not in ('direct','search','social','message','other') then raise exception 'bad src' using errcode = '22023'; end if; insert into public.parkle2_players as pl (pid, first_seen, last_active, model, os, browser, app, lang, tz, src, ref_host, screen) values (p_pid, now(), now(), left(p_model, 64), left(p_os, 64), left(p_browser, 64), p_app, left(p_lang, 16), left(p_tz, 48), p_src, left(p_ref_host, 64), left(p_screen, 32)) on conflict (pid) do update set last_active = now(), model = coalesce(excluded.model, pl.model), os = coalesce(excluded.os, pl.os), browser = coalesce(excluded.browser, pl.browser), app = coalesce(excluded.app, pl.app), lang = coalesce(excluded.lang, pl.lang), tz = coalesce(excluded.tz, pl.tz), screen = coalesce(excluded.screen, pl.screen); return true; end $function$;
REVOKE ALL ON FUNCTION public.parkle2_player_touch(text,text,text,text,boolean,text,text,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.parkle2_player_touch(text,text,text,text,boolean,text,text,text,text,text) TO "anon";
GRANT EXECUTE ON FUNCTION public.parkle2_player_touch(text,text,text,text,boolean,text,text,text,text,text) TO "authenticated";
CREATE OR REPLACE FUNCTION public.parkle2_set_badge(p_pid text, p_badge text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
      declare
        v_uid   uuid := auth.uid();
          v_badge text;
          begin
            if v_uid is null then
                raise exception 'not signed in';
                  end if;
                    if p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then
                        raise exception 'bad player key';
                          end if;
                            if p_badge is null or p_badge = '' then
                                v_badge := null;
                                  elsif p_badge in (
                                      'bus','wheel','flag','light','sign','key','pin',
                                          'crown','gem','cup','star','flame','comet','shield',
                                              'wing','medal','bolt','heart','clover','paw','prism'
                                                ) then
                                                    v_badge := p_badge;
                                                      else
                                                          raise exception 'bad badge';
                                                            end if;
                                                              update public.parkle2_leaders
                                                                   set badge = v_badge
                                                                      where pid = p_pid;
                                                                        return found;
                                                                        end;
                                                                        $function$;
REVOKE ALL ON FUNCTION public.parkle2_set_badge(text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.parkle2_set_badge(text,text) TO "anon";
GRANT EXECUTE ON FUNCTION public.parkle2_set_badge(text,text) TO "authenticated";
CREATE OR REPLACE FUNCTION public.parkle2_set_banner(p_pid text, p_banner text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
      declare
        v_uid    uuid := auth.uid();
          v_banner text;
          begin
            if v_uid is null then
                raise exception 'not signed in';
                  end if;
                    if p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then
                        raise exception 'bad player key';
                          end if;

                            if p_banner is null or p_banner = '' then
                                v_banner := null;
                                  elsif p_banner in (
                                      'stripe','laurel','checker','wave','peaks','stars','sunset',
                                          'meadow','candy','honey','blueprint','compass','tread','sakura',
                                              'tropical','winter','desert','carnival','marble','wood','aurora'
                                                ) then
                                                    v_banner := p_banner;
                                                      else
                                                          raise exception 'bad banner';
                                                            end if;

                                                              update public.parkle2_leaders
                                                                   set banner = v_banner
                                                                      where pid = p_pid;

                                                                        return found;
                                                                        end;
                                                                        $function$;
REVOKE ALL ON FUNCTION public.parkle2_set_banner(text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.parkle2_set_banner(text,text) TO "anon";
GRANT EXECUTE ON FUNCTION public.parkle2_set_banner(text,text) TO "authenticated";
CREATE OR REPLACE FUNCTION public.parkle2_set_border(p_border text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if auth.uid() is null then raise exception 'not signed in'; end if;
 if p_border is not null and p_border not in ('rosewater','matchday','blacktie','stormline','nightdrive','spectrum','evergreen','candycane','holly','frost','yuletide','polarnight','soda','pepper','runway','fireflies','limelight','eclipse','halo') then raise exception 'bad border'; end if;
 update public.parkle2_leaders set name_border=p_border
 where id=auth.uid() and name_border is distinct from p_border;
 if not found and not exists(select 1 from public.parkle2_leaders where id=auth.uid() and name_border is not distinct from p_border) then
  raise exception 'missing leaderboard row' using errcode='P0002';
 end if;
end;
$function$;
REVOKE ALL ON FUNCTION public.parkle2_set_border(text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.parkle2_set_border(text) TO "authenticated";
CREATE OR REPLACE FUNCTION public.parkle2_set_color(p_pid text, p_color text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    declare
      v_uid   uuid := auth.uid();
        v_color text;
        begin
          if v_uid is null then
              raise exception 'not signed in';
                end if;
                  if p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then
                      raise exception 'bad player key';
                        end if;
                          if p_color is null or p_color = '' then
                              v_color := null;
                                elsif p_color in (
                                    'crimson','maroon','orange','brown','olive','green','teal',
                                        'royal','navy','purple','magenta','hotpink','grey','prism'
                                          ) then
                                              v_color := p_color;
                                                else
                                                    raise exception 'bad color';
                                                      end if;
                                                        update public.parkle2_leaders
                                                             set color = v_color
                                                                where pid = p_pid;
                                                                  return found;
                                                                  end;
                                                                  $function$;
REVOKE ALL ON FUNCTION public.parkle2_set_color(text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.parkle2_set_color(text,text) TO "anon";
GRANT EXECUTE ON FUNCTION public.parkle2_set_color(text,text) TO "authenticated";
CREATE OR REPLACE FUNCTION public.parkle2_submit(p_pid text, p_name text, p_level integer, p_streak integer DEFAULT NULL::integer, p_week_levels integer DEFAULT NULL::integer, p_week_key text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
    nm text := left(btrim(coalesce(p_name, '')), 16);
      lv int := greatest(1, least(coalesce(p_level, 1), 100000));
        st int := case when p_streak is null then null else greatest(0, least(p_streak, 100000)) end;
          wl int := case when p_week_levels is null then null else greatest(0, least(p_week_levels, 100000)) end;
            wk text := nullif(btrim(coalesce(p_week_key, '')), '');
              mine parkle2_leaders%rowtype;
                out_level int;
                  hrs double precision;
                    cap int;
                      target_lv int;
                        target_st int;
                          target_wl int;
                            target_wk text;
                            begin
                              if uid is null then raise exception 'not signed in'; end if;
                                if p_pid is null or p_pid !~ '^[0-9a-f]{32}$' then raise exception 'bad player key'; end if;
                                  if nm = '' then raise exception 'bad name'; end if;
                                    if exists (select 1 from parkle2_leaders where pid = p_pid) then
                                        select * into mine from parkle2_leaders where pid = p_pid;
                                            hrs := greatest(0, extract(epoch from (now() - coalesce(mine.updated_at, now()))) / 3600);
                                                cap := 10 + floor(50 * hrs)::int;
                                                    target_lv := greatest(mine.level, least(lv, mine.level + cap));
                                                        if st is null then target_st := mine.streak; else target_st := greatest(mine.streak, least(st, mine.streak + least(cap, (target_lv - mine.level) + 2))); end if;
                                                            if wl is null then target_wl := mine.week_levels; else target_wl := greatest(mine.week_levels, least(wl, mine.week_levels + cap)); end if;
                                                                target_wk := coalesce(wk, mine.week_key);
                                                                    update parkle2_leaders set name = nm, level = target_lv, streak = target_st, week_levels = target_wl, week_key = target_wk, updated_at = now() where pid = p_pid returning level into out_level;
                                                                        select * into mine from parkle2_leaders where id = uid and (pid is null or pid <> p_pid);
                                                                            if found then
                                                                                  update parkle2_leaders set level = greatest(level, mine.level) where pid = p_pid returning level into out_level;
                                                                                        delete from parkle2_leaders where id = uid and (pid is null or pid <> p_pid);
                                                                                            end if;
                                                                                                return out_level;
                                                                                                  end if;
                                                                                                    select * into mine from parkle2_leaders where id = uid;
                                                                                                      if found then
                                                                                                          hrs := greatest(0, extract(epoch from (now() - coalesce(mine.updated_at, now()))) / 3600);
                                                                                                              cap := 10 + floor(50 * hrs)::int;
                                                                                                                  target_lv := greatest(mine.level, least(lv, mine.level + cap));
                                                                                                                      if st is null then target_st := mine.streak; else target_st := greatest(mine.streak, least(st, mine.streak + least(cap, (target_lv - mine.level) + 2))); end if;
                                                                                                                          if wl is null then target_wl := mine.week_levels; else target_wl := greatest(mine.week_levels, least(wl, mine.week_levels + cap)); end if;
                                                                                                                              target_wk := coalesce(wk, mine.week_key);
                                                                                                                                  update parkle2_leaders set pid = p_pid, name = nm, level = target_lv, streak = target_st, week_levels = target_wl, week_key = target_wk, updated_at = now() where id = uid returning level into out_level;
                                                                                                                                      return out_level;
                                                                                                                                        end if;
                                                                                                                                          insert into parkle2_leaders (id, pid, name, level, streak, week_levels, week_key, updated_at) values (uid, p_pid, nm, lv, coalesce(st, 0), coalesce(wl, 0), coalesce(wk, ''), now()) returning level into out_level;
                                                                                                                                            return out_level;
                                                                                                                                            end;
                                                                                                                                            $function$;
CREATE TRIGGER parkle2_analytics_write_guard BEFORE INSERT ON public.parkle2_analytics FOR EACH ROW EXECUTE FUNCTION parkle2_analytics_guard();
COMMIT;
