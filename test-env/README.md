# Analytics hardening staging tests

Local PostgreSQL 17 + PostgREST 13 environment that recreates the
production analytics surface (table, policies, both production triggers,
the v4 session/binding functions, the owner read path) from definitions
retrieved read-only from production, then runs the release's security and
functional battery against the migration in `../supabase/`.

## Setup

`bin/` must provide a PostgreSQL 17 tree (`bin/pg17/bin/postgres`) and a
PostgREST binary (`bin/postgrest`). In the author's workspace it is a
symlink to the owner-signin test env's `bin/`:

```sh
ln -s /path/to/owner-signin/test-env/bin bin
```

## Run

```sh
./start.sh          # cluster + schema recreation + fixtures + PostgREST
python3 run_tests.py
```

`run_tests.py` is idempotent across runs and exits non-zero on any
failure. Phases: baseline exposure on the recreated pre-release schema →
migration applied → revoke applied (full battery) → safe-disable rollback
→ re-apply + metadata cleanup. The passing log from the release run is
`test-run.log` (41 passed, 0 failed).
