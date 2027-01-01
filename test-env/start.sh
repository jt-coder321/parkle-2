#!/bin/bash
# start.sh -- local PG17 + PostgREST for the analytics hardening tests.
# Idempotent: init (if needed) + start cluster + apply auth emulation,
# gate recreation, analytics recreation and fixtures + start PostgREST.
# Mirrors the owner-signin env (bin/ is symlinked from it).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
PGPORT=55437; PGRST_PORT=3337
RUNTIME=/tmp/parkle-ana
DATA=$RUNTIME/data; SOCK=$RUNTIME/sock; BINRT=$RUNTIME/pg17bin
mkdir -p "$RUNTIME" "$SOCK"
chmod 777 "$RUNTIME" "$SOCK" 2>/dev/null || true

run_pg() {
  if [ "$(id -u)" = "0" ]; then su nobody -s /bin/bash -c "$1"; else bash -c "$1"; fi
}

if [ ! -x "$BINRT/bin/postgres" ]; then
  rm -rf "$BINRT"; mkdir -p "$BINRT"
  cp -a "$HERE/bin/pg17/." "$BINRT/"
  chmod -R a+rX "$BINRT"
fi
"$BINRT/bin/postgres" --version

if [ ! -s "$DATA/PG_VERSION" ]; then
  rm -rf "$DATA"; mkdir -p "$DATA"; chmod 700 "$DATA"
  if [ "$(id -u)" = "0" ]; then chown nobody:nogroup "$DATA" "$SOCK"; fi
  run_pg "$BINRT/bin/initdb -D $DATA -U postgres --auth=trust --encoding=UTF8"
fi
if [ "$(id -u)" = "0" ]; then chown -R nobody:nogroup "$DATA" "$SOCK" 2>/dev/null || true; fi

if run_pg "$BINRT/bin/pg_ctl -D $DATA status" >/dev/null 2>&1; then
  echo "postgres: already running"
else
  run_pg "$BINRT/bin/pg_ctl -D $DATA -l $RUNTIME/pg.log -o '-p $PGPORT -k $SOCK -c listen_addresses=127.0.0.1' -w start"
fi

PSQL_BIN="${PSQL_BIN:-$BINRT/bin/psql}"
[ -x "$PSQL_BIN" ] || PSQL_BIN="$HOME/.local/lib/python3.12/site-packages/pgserver/pginstall/bin/psql"
PSQL="$PSQL_BIN -h 127.0.0.1 -p $PGPORT -U postgres"
$PSQL -d postgres -tAc "select 1 from pg_database where datname='parkle_ana_test'" | grep -q 1 \
  || $PSQL -d postgres -c 'create database parkle_ana_test'
for f in auth_emulation.sql gate-recreation.sql analytics-recreation.sql fixtures.sql; do
  $PSQL -d parkle_ana_test -v ON_ERROR_STOP=1 -f "$HERE/$f" >/dev/null
done
echo "postgres: ready on 127.0.0.1:$PGPORT (socket $SOCK), db=parkle_ana_test"

if [ -f "$RUNTIME/postgrest.pid" ] && kill -0 "$(cat "$RUNTIME/postgrest.pid")" 2>/dev/null; then
  echo "postgrest: already running (pid $(cat "$RUNTIME/postgrest.pid"))"
else
  nohup "$HERE/bin/postgrest" "$HERE/postgrest.conf" >"$RUNTIME/postgrest.log" 2>&1 &
  echo $! > "$RUNTIME/postgrest.pid"
  for i in $(seq 1 30); do
    curl -sf "http://127.0.0.1:$PGRST_PORT/" >/dev/null 2>&1 && break || sleep 0.5
  done
  echo "postgrest: pid $(cat "$RUNTIME/postgrest.pid") on http://127.0.0.1:$PGRST_PORT/ (log $RUNTIME/postgrest.log)"
fi
"$HERE/bin/postgrest" --version
