#!/usr/bin/env bash
# Only a disposable localhost database is supported; never set a remote URI.
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${PARKLE_PG_BIN:?Set PostgreSQL 17.12 bin directory}"
: "${PARKLE_POSTGREST:?Set PostgREST executable}"
RUN="$(mktemp -d)"
trap '"$PARKLE_PG_BIN/pg_ctl" -D "$RUN/data" -m fast stop >/dev/null 2>&1 || true; rm -rf "$RUN"' EXIT
"$PARKLE_PG_BIN/initdb" --auth-local=trust --auth-host=trust -U postgres -D "$RUN/data" >"$RUN/init.log" 2>&1
"$PARKLE_PG_BIN/pg_ctl" -D "$RUN/data" -o "-h 127.0.0.1 -p 55492 -c unix_socket_directories=''" -l "$RUN/server.log" start >/dev/null
node tests/legacy-recovery-db/server-test.js
