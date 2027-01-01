# Legacy recovery integrity: live HTTP regression
The harness constructs a disposable PostgreSQL 17.12 instance on 127.0.0.1:55492 and a PostgREST on 127.0.0.1:55493. It installs the original catalogue fixture, then the checked-in v4 migrations, then the verified production function bodies and synthetic first-open configuration. All player/session IDs, codes, saves, and snapshots are fixtures; no production rows or credentials are used. The migration's exact body-hash preflight must pass before HTTP tests run.

Prerequisites: PostgreSQL 17.12, PostgREST 13.x, Node 20+, and the pg npm dependency available via NODE_PATH. Run:
```sh
PARKLE_PG_BIN=/path/to/pg/bin PARKLE_POSTGREST=/path/to/postgrest NODE_PATH=/path/to/node_modules bash tests/legacy-recovery-db/run.sh
```

Never use a production connection or run as root (initdb prohibits it).
