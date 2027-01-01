#!/usr/bin/env python3
"""run_tests.py -- end-to-end assertions for the Parkle 2 analytics
ingestion hardening release against the locally recreated production
surface (PG17 + real PostgREST).

Prereq: ./start.sh has run. Phases:
  0  baseline exposure on the recreated pre-release schema
  1  forward migration applied (revoke NOT yet applied)
  2  revoke applied -> the full security + functional battery
  3  safe-disable rollback -> ingestion off, direct insert stays closed
  4  migration re-applied -> ingestion works again; metadata cleanup
Exit code 0 iff every assertion passes.
"""
import json, os, subprocess, sys, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
TREE = os.path.dirname(HERE)
BASE = "http://127.0.0.1:3337"
PSQL_BIN = os.path.expanduser("~/.local/lib/python3.12/site-packages/pgserver/pginstall/bin/psql")
if not os.path.exists(PSQL_BIN):
    PSQL_BIN = "/tmp/parkle-ana/pg17bin/bin/psql"
PSQL = [PSQL_BIN, "-h", "127.0.0.1", "-p", "55437", "-U", "postgres", "-d", "parkle_ana_test", "-tAc"]

A, B, C, O, R1, R2, H = ("11111111-1111-1111-1111-111111111111",
                         "22222222-2222-2222-2222-222222222222",
                         "33333333-3333-3333-3333-333333333333",
                         "44444444-4444-4444-4444-444444444444",
                         "55555555-5555-5555-5555-555555555555",
                         "66666666-6666-6666-6666-666666666666",
                         "77777777-7777-7777-7777-777777777777")
SID = {u: "a" + u[1:] for u in (A, B, C, O, R1, R2, H)}
PIDA = "a" * 32
PIDC = "c" * 32
PIDO = "e" * 32

passed = failed = 0
def check(name, cond, extra=""):
    global passed, failed
    if cond: passed += 1; print(f"PASS  {name}")
    else:    failed += 1; print(f"FAIL  {name}  {extra}")

def sql(q):
    r = subprocess.run(PSQL + [q], capture_output=True, text=True)
    if r.returncode != 0: raise RuntimeError("psql: " + r.stderr)
    return r.stdout.strip()

def sql_file(path):
    r = subprocess.run(PSQL[:9] + ["-v", "ON_ERROR_STOP=1", "-f", path],
                       capture_output=True, text=True)
    if r.returncode != 0: raise RuntimeError(f"psql -f {path}: " + r.stderr)
    sql("notify pgrst, 'reload schema'")
    time.sleep(0.8)

def jwt(uid, role="authenticated", sid=True):
    args = ["python3", os.path.join(HERE, "mint.py"), uid, role]
    if sid: args.append(SID[uid])
    return subprocess.run(args, capture_output=True, text=True).stdout.strip()

def req(method, path, token=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(BASE + path, data=data, method=method)
    if data: r.add_header("Content-Type", "application/json")
    if token: r.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(r) as resp:
            txt = resp.read().decode()
            return resp.status, (json.loads(txt) if txt else None)
    except urllib.error.HTTPError as e:
        txt = e.read().decode()
        try: return e.code, json.loads(txt)
        except Exception: return e.code, txt

def ingest(token, batch_id, rows):
    return req("POST", "/rpc/parkle2_ana_ingest", token,
               {"p_batch_id": batch_id, "p_rows": rows})

def row(**kw):
    base = {"level": 10, "event": "start", "booster": None, "version": "5.56",
            "moves": 3, "sec": 40, "count": 1, "amount": None, "pid": None, "pname": None}
    base.update(kw)
    return base

def n_analytics():
    return int(sql("select count(*) from public.parkle2_analytics"))

def reset():
    sql("truncate public.parkle2_analytics")
    sql("do $$ begin "
        "if exists (select 1 from pg_tables where schemaname='public' and tablename='parkle2_ana_batches') then "
        "execute 'truncate public.parkle2_ana_batches, public.parkle2_ana_rate'; end if; end $$")

def add_user(uid):
    sql(f"insert into auth.users(id,email) values ('{uid}','x@test.local') on conflict do nothing")
    sql(f"insert into auth.sessions(id,user_id) values ('{SID[uid]}','{uid}') on conflict do nothing")

# =======================================================================
print("== phase 0: baseline exposure on the recreated pre-release schema")
# Re-applying the recreation restores the pre-release grants/policies, so
# the suite is idempotent across runs (a previous run's phase 2 revoke
# otherwise persists in the local database).
sql_file(os.path.join(HERE, "analytics-recreation.sql"))
reset()
st, _ = req("POST", "/parkle2_analytics", None,
            [row(event="win", booster="lift")])
check("P0 unauthenticated direct insert succeeds pre-release (the exposure)",
      st in (200, 201) and n_analytics() == 1, f"status={st} rows={n_analytics()}")
st, _ = req("POST", "/parkle2_analytics", None,
            [row(event="win", pid="b" * 32, pname="Spoofed")])
check("P0 unauthenticated insert can attribute events to any pid (impersonation)",
      st in (200, 201) and sql("select pname from public.parkle2_analytics where pid='" + "b" * 32 + "'") == "Spoofed",
      f"status={st}")

print("== phase 1: forward migration applied, revoke NOT yet applied")
sql_file(os.path.join(TREE, "supabase", "parkle2_analytics_ingest.sql"))
reset()
tokA = jwt(A)
st, res = ingest(tokA, "ana-phase1-ok", [row(event="win", booster="lift", pid=PIDA)])
check("P1 valid authenticated ingest succeeds via the RPC",
      st == 200 and res and res.get("ok") is True and res.get("accepted") == 1, f"{st} {res}")
r = sql("select pid, pname from public.parkle2_analytics").split("|")
check("P1 bound pid attached, display name taken from the leaderboard row",
      r == [PIDA, "Tester"], str(r))

print("== phase 2: revoke applied -- security battery")
sql_file(os.path.join(TREE, "supabase", "parkle2_analytics_revoke.sql"))
reset()

# (1) unauthenticated submissions rejected
st, _ = ingest(None, "ana-anon-1", [row()])
check("S1a RPC with no session is refused", st in (401, 403, 404) and n_analytics() == 0, f"status={st}")
st, _ = ingest(jwt(A, role="anon"), "ana-anon-2", [row()])
check("S1b RPC with an anon-role token is refused", st in (401, 403, 404) and n_analytics() == 0, f"status={st}")
st, res = ingest(jwt(A, sid=False), "ana-nosess", [row()])
check("S1c authenticated token without a live auth session is refused (42501)",
      st == 403 and isinstance(res, dict) and res.get("code") == "42501" and n_analytics() == 0,
      f"status={st} res={res}")

# (2) direct table inserts cannot bypass
st, _ = req("POST", "/parkle2_analytics", None, [row()])
check("S2a direct insert, no session, refused after revoke", st in (401, 403, 404) and n_analytics() == 0, f"status={st}")
st, _ = req("POST", "/parkle2_analytics", tokA, [row()])
check("S2b direct insert, authenticated, refused after revoke", st in (401, 403, 404) and n_analytics() == 0, f"status={st}")

# (3) valid authenticated submissions succeed (full functional mix)
mix = [
    row(event="start", level=231),
    row(event="win", level=231, booster="lift+pull", moves=55, sec=300),
    row(event="booster", booster="lift", pid=PIDA),
    row(event="coin_earn", booster="win_base", amount=120, pid=PIDA),
    row(event="coin_spend", booster="flair:badge:comet", amount=300, pid=PIDA),
    row(event="session", level=12, booster="2027-01-01", moves=30, sec=3600, count=12, amount=5000, pid=PIDA),
    row(event="spin", booster="s2:seg0", moves=87, sec=3, amount=250),
    row(event="bonus_claim", booster="x3", moves=450, sec=120, amount=45),
    row(event="bonus_offer", amount=75),
    row(event="shop_view", booster="cat:badges"),
    row(event="shop_open", booster="boost"),
    row(event="settings", booster="sound"),
    row(event="error", booster="js:other"),
    row(event="restore", booster="restore"),
    row(event="relief_take", booster="bay"),
    row(event="dead_end", level=231, moves=80, sec=400),
    row(event="first_clear", level=231, booster="mix"),
    row(event="restart", level=231),
    row(event="rescue", level=231),
    row(event="unlock", level=231),
    row(event="relief_offer", level=231),
]
st, res = ingest(tokA, "ana-mix-1", mix)
check("S3/F1 realistic 21-event batch fully accepted",
      st == 200 and res and res.get("accepted") == 21 and res.get("rejected") == 0, f"{st} {res}")
check("F1 stored session row keeps folded count and balance snapshot",
      sql("select count||'|'||amount from public.parkle2_analytics where event='session'") == "12|5000")
check("F1 stored amounts/boosters match the submission",
      sql("select amount from public.parkle2_analytics where event='coin_spend'") == "300"
      and sql("select booster from public.parkle2_analytics where event='spin'") == "s2:seg0")

# producer-shape regression: wins/dead-ends after a paid continue carry
# 'rescue' in the booster combo (anaEnd joins anaRun.boost keys, up to 5)
st, res = ingest(tokA, "ana-rescue-1", [
    row(event="win", booster="lift+rescue"),
    row(event="win", booster="rescue"),
    row(event="dead_end", booster="rescue"),
    row(event="first_clear", booster="lift+spot+pull+mix+rescue"),
    row(event="win", booster="constructor"),
])
check("S3b rescue-tainted booster combos accepted; proto key still rejected",
      res and res.get("accepted") == 4 and res.get("rejected") == 1, f"{res}")

# (7) impersonation
before = n_analytics()
st, res = ingest(tokA, "ana-spoof-1", [row(event="win", pid=PIDC, pname="FakeName")])
got = sql("select coalesce(pid,'~')||'|'||coalesce(pname,'~') from public.parkle2_analytics order by id desc limit 1")
check("S7a A cannot attribute events to C's pid (stored unattributed)",
      res and res.get("accepted") == 1 and got == "~|~", got)
tokB = jwt(B)
st, res = ingest(tokB, "ana-spoof-2", [row(event="win", pid=PIDA, pname="FakeName")])
got = sql("select coalesce(pid,'~') from public.parkle2_analytics order by id desc limit 1")
check("S7b unbound user B cannot attach A's pid", res and res.get("accepted") == 1 and got == "~", got)
st, res = ingest(tokA, "ana-spoof-3", [row(event="win", pid=PIDA, pname="FakeName")])
got = sql("select pname from public.parkle2_analytics order by id desc limit 1")
check("S7c display name comes from trusted data, not the payload", got == "Tester", got)
st, res = ingest(tokB, "ana-plain-b", [row(event="start"), row(event="win", booster=None)])
check("S7d unbound session's plain gameplay analytics are accepted unattributed",
      res and res.get("accepted") == 2
      and sql("select count(*) from public.parkle2_analytics where pid is null") != "0", f"{res}")

# B3: bound pid with NO leaders row stores no name (payload name never trusted)
D = "88888888-8888-8888-8888-888888888888"; SID[D] = "a" + D[1:]
add_user(D)
sql(f"insert into public.parkle2_bindings(pid,uid,via) values ('{'d' * 32}','{D}','test') on conflict do nothing")
tokD = jwt(D)
st, res = ingest(tokD, "ana-noname-1", [row(event="win", pid="d" * 32, pname="Impostor")])
got = sql("select pid||'|'||coalesce(pname,'~') from public.parkle2_analytics order by id desc limit 1")
check("B3 bound pid without a leaders row: pid attached, payload name NOT stored",
      res and res.get("accepted") == 1 and got == "d" * 32 + "|~", got)

# B3b: no payload name survives on ANY row — null pid, malformed pid and
# uppercase pid all store pname NULL (only a verified pid's leaders name
# is ever written, by the resolver)
st, res = ingest(tokA, "ana-noname-2", [
    row(event="start", pid=None, pname="ImpostorNoPid"),
    row(event="start", pid="ZZZZ-not-hex", pname="ImpostorBadPid"),
    row(event="start", pid="A" * 32, pname="ImpostorUpperPid"),
])
n_named = sql("select count(*) from public.parkle2_analytics where pname like 'Impostor%'")
check("B3b payload display names never stored (null/malformed/uppercase pid)",
      res and res.get("accepted") == 3 and n_named == "0", f"accepted={res} named={n_named}")

# (8)+(9) duplicates, sequential and concurrent
reset()
batch = [row(event="win", pid=PIDA), row(event="start")]
st, r1 = ingest(tokA, "ana-dup-1", batch)
st, r2 = ingest(tokA, "ana-dup-1", batch)
check("S8/S9a retry of an accepted batch is a no-op duplicate",
      r1.get("accepted") == 2 and r2.get("duplicate") is True and n_analytics() == 2, f"{r1} {r2} rows={n_analytics()}")
with ThreadPoolExecutor(max_workers=6) as ex:
    rs = list(ex.map(lambda _: ingest(tokA, "ana-dup-2", batch)[1], range(6)))
acc = sum((x or {}).get("accepted", 0) for x in rs)
check("S9b six concurrent copies of one batch insert exactly once",
      acc == 2 and n_analytics() == 4, f"accepted_sum={acc} rows={n_analytics()}")
R3 = "99999999-9999-9999-9999-999999999999"; SID[R3] = "a" + R3[1:]
add_user(R3)
tokR3 = jwt(R3)
with ThreadPoolExecutor(max_workers=6) as ex:
    rs = list(ex.map(lambda _: ingest(tokR3, "ana-dup-3", batch)[1], range(6)))
acc = sum((x or {}).get("accepted", 0) for x in rs)
check("B4 concurrent duplicates are charged once (claim precedes the rate take)",
      acc == 2 and sql(f"select rows from public.parkle2_ana_rate where uid='{R3}'") == "2",
      f"accepted_sum={acc}")

# (5) oversized batches and payloads
before = n_analytics()
st, res = ingest(tokA, "ana-big-1", [row() for _ in range(51)])
check("S5a 51-row batch refused, nothing stored",
      res and res.get("ok") is False and res.get("reason") == "bad_batch" and n_analytics() == before, f"{res} {before}->{n_analytics()}")
fat = [row(pname="x" * 1400) for _ in range(50)]
st, res = ingest(tokA, "ana-big-2", fat)
check("S5b >64KB payload refused, nothing stored",
      res and res.get("ok") is False and res.get("reason") == "bad_batch" and n_analytics() == before, f"{res} {before}->{n_analytics()}")
st, res = ingest(tokA, "x", [row()])
check("S5c malformed batch id refused", res and res.get("ok") is False and res.get("reason") == "bad_batch_id", f"{res}")
st, res = ingest(tokA, "ana-big-3", [])
check("S5d empty batch refused", res and res.get("ok") is False and res.get("reason") == "bad_batch", f"{res}")

# (6) invalid events and values
invalids = [
    row(event="teleport"),                                  # unknown event
    row(event="win", level=-1),                             # level below range
    row(event="win", level=10001),                          # level above range
    row(event="win", moves=3.5),                            # fractional moves
    row(event="win", moves=10**30),                         # extreme number
    row(event="win", version="x"),                          # bad version shape
    row(event="win", version="5.56.1.2"),                   # bad version shape
    row(event="coin_earn", booster="win_base", amount=5001),# over the earn ceiling
    row(event="coin_spend", booster="shop:x", amount=-5),   # negative amount
    row(event="start", booster="lift"),                     # booster on a boosterless event
    row(event="booster", booster="rescue"),                 # not a booster key
    row(event="win", booster="lift+rescue+warp"),           # bad combo token
    row(event="session", booster="Jan 1"),                  # session booster not a day
    row(event="spin", booster="seg0"),                      # malformed spin key
    row(event="bonus_claim", booster="3x"),                 # malformed multiplier
    row(event="error", booster="has space"),                # bad error label
    row(event="start", count=0),                            # count below 1
    row(event="start", count=1001),                         # count above fold cap
    row(event="start", sec=604801),                         # sec above ceiling
    dict(row(), device="abc"),                              # unexpected field
    dict(row(), amount="lots"),                             # amount wrong type
    "not-an-object",                                        # row not an object
]
before = n_analytics()
st, res = ingest(tokA, "ana-invalid-1", invalids)
check("S6a every malformed row rejected, none stored",
      res and res.get("accepted") == 0 and res.get("rejected") == len(invalids) and n_analytics() == before,
      f"{res} rows {before}->{n_analytics()}")
st, res = ingest(tokA, "ana-invalid-2", [row(event="win"), row(event="nope"), row(event="start"), row(event="win", level=-3)])
check("S6b mixed batch: valid rows land, invalid rows drop",
      res and res.get("accepted") == 2 and res.get("rejected") == 2, f"{res}")

# B1 regression: an extreme negative amount is rejected per-row, never an exception
poison = row(event="coin_earn", booster="win_base"); poison["amount"] = -1e100
before = n_analytics()
st, res = ingest(tokA, "ana-poison-1", [row(event="win"), poison, row(event="start")])
check("B1 extreme negative amount rejected per-row; valid rows still land",
      res and res.get("accepted") == 2 and res.get("rejected") == 1 and n_analytics() == before + 2,
      f"{res} rows {before}->{n_analytics()}")

# B2: the guard trigger's per-pid ceiling (300 rows / 10 min) is mirrored
# by a pre-check: attributed batches approaching it are refused cleanly
n0 = int(sql(f"select count(*) from public.parkle2_analytics where pid='{PIDA}' and created_at > now() - interval '10 minutes'"))
seed = 290 - n0
if seed > 0:
    sql(f"insert into public.parkle2_analytics(level,event,version,pid,pname) "
        f"select 10,'start','5.56','{PIDA}','Tester' from generate_series(1,{seed})")
tot = lambda: sql(f"select count(*) from public.parkle2_analytics where pid='{PIDA}' and created_at > now() - interval '10 minutes'")
check("B2 setup: 290 attributed rows in the window", tot() == "290", tot())
st, res = ingest(tokA, "ana-pidcap-1", [row(event="start", pid=PIDA) for _ in range(20)])
check("B2a a batch that would cross 300 attributed rows is refused as rate_limited (no exception, no partial insert)",
      res and res.get("ok") is False and res.get("reason") == "rate_limited" and tot() == "290", f"{res} total={tot()}")
st, res = ingest(tokA, "ana-pidcap-2", [row(event="start", pid=PIDA) for _ in range(10)])
check("B2b a batch landing exactly on 300 attributed rows is accepted",
      res and res.get("accepted") == 10 and tot() == "300", f"{res} total={tot()}")
st, res = ingest(tokA, "ana-pidcap-3", [row(event="start", pid=PIDA)])
check("B2c the next attributed row is refused by the pre-check, not by a trigger exception",
      res and res.get("reason") == "rate_limited" and tot() == "300", f"{res} total={tot()}")

# (4) rate limits: parallel burst against the minute cap
add_user(R1); add_user(R2); add_user(H)
tokR1 = jwt(R1)
def burst(i):
    return ingest(tokR1, f"ana-burst-{i}", [row(event="start")])[1]
with ThreadPoolExecutor(max_workers=20) as ex:
    rs = list(ex.map(burst, range(20)))
ok_n = sum(1 for x in rs if x and x.get("ok") is True)
rl_n = sum(1 for x in rs if x and x.get("reason") == "rate_limited")
check("S4a 20 parallel requests: minute burst cap (15) holds atomically",
      ok_n == 15 and rl_n == 5, f"ok={ok_n} rate_limited={rl_n}")
check("S4b burst stored exactly the accepted rows",
      sql(f"select rows from public.parkle2_ana_rate where uid='{R1}'") == "15")
# daily caps at their boundaries, seeded counters
today = sql("select (now() at time zone 'utc')::date")
def seed_rate(req_n, rows_n, ev_n):
    sql(f"delete from public.parkle2_ana_rate where uid='{R2}'")
    sql(f"insert into public.parkle2_ana_rate(uid,day,req,rows,events,min_bucket,min_req) "
        f"values ('{R2}','{today}',{req_n},{rows_n},{ev_n},date_trunc('minute',clock_timestamp()),0)")
tokR2 = jwt(R2)
seed_rate(399, 2490, 9900)
st, res = ingest(tokR2, "ana-cap-1", [row() for _ in range(10)])
check("S4c batch landing exactly on the daily row cap is accepted",
      res and res.get("ok") is True and res.get("accepted") == 10, f"{res}")
st, res = ingest(tokR2, "ana-cap-2", [row()])
check("S4d the 401st request of the day is rate limited",
      res and res.get("ok") is False and res.get("reason") == "rate_limited", f"{res}")
seed_rate(0, 2490, 0)
st, res = ingest(tokR2, "ana-cap-3", [row() for _ in range(50)])
check("S4e a batch that would cross the daily row cap is refused whole",
      res and res.get("reason") == "rate_limited", f"{res}")
seed_rate(0, 0, 9995)
st, res = ingest(tokR2, "ana-cap-4", [row(count=10)])
check("S4f a batch that would cross the daily event cap is refused",
      res and res.get("reason") == "rate_limited", f"{res}")
seed_rate(0, 0, 9995)
st, res = ingest(tokR2, "ana-cap-5", [row(count=5)])
check("S4g a batch landing exactly on the daily event cap is accepted",
      res and res.get("ok") is True, f"{res}")

# (10) no secrets in analytics storage
frag = tokA.split(".")[1][:16]
n = sql(f"select (select count(*) from public.parkle2_analytics where coalesce(pid,'')||coalesce(pname,'')||coalesce(booster,'') like '%{frag}%') + "
        f"(select count(*) from public.parkle2_analytics where coalesce(booster,'') like '%eyJ%')")
check("S10 no credential material in stored analytics rows", n == "0", n)

# (11) abuse did not touch saves or other players' state
check("S11 leaders/saves fixtures untouched by the abuse battery",
      sql("select count(*) from public.parkle2_leaders") == "2"
      and sql("select count(*) from public.parkle2_bindings") == "3"
      and sql("select count(*) from auth.users") == "9")

# (12) read authorization intact
tokO = jwt(O)
total = int(sql("select count(*) from public.parkle2_analytics"))
st, rows = req("POST", "/rpc/parkle2_ana_read", tokO, {"p_pid": PIDO, "p_limit": 1000, "p_offset": 0})
check("S12a owner read still works after the revoke (real production reader, real rows)",
      st == 200 and isinstance(rows, list) and len(rows) == min(1000, total)
      and all("event" in r and "created_at" in r for r in rows), f"status={st} rows={len(rows) if isinstance(rows, list) else rows} total={total}")
st, _ = req("POST", "/rpc/parkle2_ana_read", tokA, {"p_pid": PIDO, "p_limit": 5, "p_offset": 0})
check("S12b non-owner read still refused", st in (400, 401, 403), f"status={st}")
st, _ = req("POST", "/rpc/parkle2_ana_read", None, {"p_pid": PIDO, "p_limit": 5, "p_offset": 0})
check("S12c anonymous read still refused", st in (400, 401, 403, 404), f"status={st}")

# S13: internal helpers are not client-executable (migration grants verified over HTTP)
for fn, body in [("parkle2_ana_row", {"p_row": {}}),
                 ("parkle2_ana_rate_take", {"p_uid": A, "p_rows": 1, "p_events": 1}),
                 ("parkle2_ana_meta_cleanup", {})]:
    st1, _ = req("POST", "/rpc/" + fn, tokA, body)
    st2, _ = req("POST", "/rpc/" + fn, None, body)
    check(f"S13 {fn} refused for authenticated and anon callers",
          st1 in (401, 403, 404) and st2 in (401, 403, 404), f"{st1}/{st2}")

# F5: a heavy legitimate day never hits the limits
tokH = jwt(H)
allok = True
for i in range(9):
    st, res = ingest(tokH, f"ana-heavy-{i}", [row(event="start", level=100 + j) for j in range(46)])
    if not (res and res.get("accepted") == 46): allok = False
check("F5 heavy legitimate day (9 batches x 46 rows = 414 rows) fully accepted",
      allok and sql(f"select rows from public.parkle2_ana_rate where uid='{H}'") == "414")

print("== phase 3: safe-disable rollback")
sql_file(os.path.join(TREE, "supabase", "parkle2_analytics_ingest_rollback.sql"))
st, _ = ingest(tokA, "ana-rb-1", [row()])
check("R1 after safe-disable the RPC refuses authenticated calls", st in (401, 403, 404), f"status={st}")
st, _ = req("POST", "/parkle2_analytics", tokA, [row()])
check("R2 safe-disable does NOT reopen direct inserts", st in (401, 403, 404), f"status={st}")

print("== phase 4: re-apply migration; metadata cleanup")
sql_file(os.path.join(TREE, "supabase", "parkle2_analytics_ingest.sql"))
st, res = ingest(tokA, "ana-rb-2", [row(event="win")])
check("R3 ingestion works again after re-applying the migration",
      st == 200 and res and res.get("ok") is True, f"{st} {res}")
sql(f"insert into public.parkle2_ana_batches(uid,batch_id,accepted_at) values ('{A}','ana-old-batch', now() - interval '40 days')")
sql(f"insert into public.parkle2_ana_rate(uid,day,req,rows,events,min_bucket,min_req) values ('{A}','{today}'::date - 10,5,5,5,now(),0) on conflict do nothing")
out = sql("select public.parkle2_ana_meta_cleanup()")
check("R4 cleanup deletes only stale metadata",
      sql("select count(*) from public.parkle2_ana_batches where batch_id='ana-old-batch'") == "0"
      and sql(f"select count(*) from public.parkle2_ana_batches where uid='{A}'") != "0", out)

print(f"\n{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
