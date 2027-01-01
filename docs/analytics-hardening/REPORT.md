# Analytics Security Hardening — release report

Status: implemented and verified in staging. **Not deployed.** No production
changes of any kind were made by this work; production was only read, through
the read-only Supabase connection. Deployment needs the owner's approval of
this report and the plan in section 9.

## 1. Verified root cause and existing exposure

Every claim from the earlier review was re-verified against current main
(build `cc8d5b`, since superseded on main by the name-filter build) and the
production database (PostgreSQL 17.12, project `parkle`) on 2026-12-31 /
2027-01-01:

| Claim | Verdict | Evidence |
|---|---|---|
| Analytics are submitted from `src/p_mech.js` through `anaFlush()` | Confirmed | `anaFlush()` posts the aggregated queue |
| The client aggregates into batches of up to 50 rows | Confirmed | `anaAggregateQueue(...).slice(0,50)` |
| A successful upload is followed by a five-minute cooldown | Confirmed | `anaNextTry = Date.now() + 5*60*1000` on success; exponential backoff to 6 h on failure |
| Analytics go directly to `/rest/v1/parkle2_analytics` with the public API key and no authenticated session | Confirmed | The POST carries only the `apikey` header — no `Authorization` |
| The database permits unauthenticated analytics inserts | Confirmed | Table ACL grants INSERT to `anon` and `authenticated`; RLS policy "anyone can add anonymous analytics" (INSERT, `WITH CHECK (true)`) for both roles |
| Reads use `parkle2_ana_read` | Confirmed | The owner Data page pages through `parkle2_ana_read` → `parkle2_ana_read_v4_private`, gated on a live session plus a `parkle2_v4_admin_sessions` row. Direct table SELECT is **not** granted to client roles, so reads were never the open door; writes are |

Existing partial mitigations found in production (from the Dec 30 pipes fix
and the v4 release — both left exactly as they are):

- Trigger `parkle2_v4_analytics_sanitize`: forces a server timestamp, nulls
  malformed pids, strips prototype-pollution booster keys, truncates names.
- Trigger `parkle2_analytics_guard`: rejects negative amounts and per-event
  amount ceilings, and raises when one pid exceeds 300 rows in 10 minutes.
  Its weaknesses: it keys on the **client-supplied** pid (rotate pids to
  evade), NULL-pid rows bypass it entirely, and it validates almost nothing
  else (any event name, any level, any string passes).

Net exposure before this release: anyone holding the game's public API key
(it ships in the client) can insert unlimited fabricated analytics rows with
any event, any values, and any player's pid/name attached — spamming the
table, poisoning every aggregate the owner dashboard computes, and
impersonating players in per-player reporting. Reproduced in staging
(phase 0 of the test log): an unauthenticated POST inserted a row
attributed to an arbitrary pid with a chosen display name.

### Measured production volume (basis for the limits)

From `parkle2_analytics` (read-only queries, 2027-01-01):

- 3,633 rows total, first row 2026-12-19, 8 distinct pids; 2,089 rows
  predate pid attribution (pid is NULL).
- Peak day: 1,106 rows / 1,413 folded events (2026-12-31, all players).
- Heaviest single-player day: **415 rows** and **684 folded events**
  (session rows fold a day's sittings, which is why events can exceed rows).
- Observed field maxima: level 307, moves 809, sec 83,150 (folded session),
  count 313 (folded), amount 12,231 (session balance snapshot), booster
  length 23, name length 10. Versions are `major.minor[.patch]` strings.

## 2. What was built

### Server (`supabase/parkle2_analytics_ingest.sql`, additive)

- **`parkle2_ana_ingest(p_batch_id text, p_rows jsonb) returns jsonb`** —
  the only client write path. SECURITY DEFINER, fixed `search_path`,
  EXECUTE revoked from PUBLIC/`anon`, granted to `authenticated` only.
  It refuses callers without a live verified session
  (`parkle2_v4_session_live()`, the same gate the rest of the v4 family
  uses) and takes the user id from `auth.uid()` — never from the payload.
- **Validation** (`parkle2_ana_row`, internal, not client-executable):
  every row is checked against an allowlist derived from the game's actual
  event producers and normalized before insert; unknown events, unexpected
  fields, wrong types, fractional or out-of-range numbers, malformed
  booster keys and over-ceiling amounts are dropped per-row and counted.
  Amount ceilings are identical to the existing guard trigger's, and the
  endpoint separately mirrors the trigger's per-pid row ceiling as a
  pre-check (section 8), so an accepted batch never trips that trigger.
  The allowlist itself lives in the SQL, next to the code that enforces
  it.
- **Rate limiting** (`parkle2_ana_rate` + `parkle2_ana_rate_take`): one
  atomic conditional upsert charges the request, its accepted rows and its
  folded event total together, or nothing. Per authenticated user:
  15 requests/minute (burst), 400 requests/day, 2,500 rows/day,
  10,000 folded events/day. Against the measured maxima that is roughly
  6x headroom on rows (415), 14x on events (684), and the minute cap is
  15x the legitimate client's own cadence (one flush per 5 minutes after a
  success). Limits are per user only — there is no global bucket, and no
  caller-supplied network identity is trusted anywhere.
- **Impersonation prevention**: a row's pid is attached only when
  `parkle2_v4_bound(pid)` proves the caller's session owns that player
  (the existing v4 binding model — knowledge of a pid is not proof).
  Otherwise the row is stored with pid and name NULL: legitimate
  non-identifying gameplay analytics from unbound sessions still land.
  Display names come only from the leaderboard row for a verified pid,
  never from the payload (a verified pid with no leaderboard row stores
  no name). The function never writes to any ownership, binding,
  save or recovery table.
- **Idempotency** (`parkle2_ana_batches`, primary key `(uid, batch_id)`):
  the batch id is claimed before the rate take, in the same transaction
  as the row inserts. A retry — sequential or concurrent — finds the
  claim, inserts nothing and is charged nothing; if the rate take
  refuses, the claim is released so the same batch can be retried later.
- **Metadata cleanup** (`parkle2_ana_meta_cleanup`, owner-run): deletes
  dedupe records older than 30 days and rate rows older than 8 days.
  Created but **not scheduled**; nothing in the migration installs a cron.
- One additive index on `parkle2_analytics(created_at, id)` for the
  dashboard's paged reads (the table previously had only its PK index).

### Client (`src/p_mech.js`)

- `anaFlush()` now sends through the RPC with the player's **already-live**
  session token. It never starts a sign-in, a token refresh or a CAPTCHA
  flow: with no live session it returns silently and the events stay
  queued (sessions are established by the game's normal cloud flows).
- The batch is built once and **persisted before transmitting** in a
  dedicated localStorage key (`parkle2.anaBatch` — the save itself, its key
  and its shape are untouched), then re-sent verbatim after a lost
  response or an app restart; the server dedupes on the batch id. If the
  batch record cannot be persisted, the flush aborts silently and sends
  nothing.
- The batch record keeps its exact source events, and they **leave the
  queue at build time**. Acceptance therefore removes nothing, and no
  later queue churn (the 500-entry cap, save merges, restores) can make
  an acceptance delete unsent events or a retry resend sent ones. A
  batch restored after a crash in the build/persist window is
  reconciled against the queue by exact content before it is resent.
  A batch the server calls undeliverable as built (`bad_*`) is dropped
  rather than retried forever, so it can never block the queue.
- The Data page's queued-events count includes the events a pending
  batch is holding, so it stays truthful while a batch is retained.
- Aggregation, the 50-row cap, the 5-minute success cooldown and the
  exponential failure backoff are unchanged, so the dashboard's math and
  the upload cadence are unchanged. Rate-limit responses take the normal
  backoff path with the batch retained.
- `src/p_game3.js` gains two test-only exports (`anaFlush`, `anaQueue`) in
  the existing `sbTest` hook, used by the new `tests/ana-ingest.js` suite.

### The revoke (`supabase/parkle2_analytics_revoke.sql`, separate file)

Drops the permissive INSERT policy and revokes table INSERT from `anon`
and `authenticated`. It ships as its own file because it is applied
**last**, after the new client is live (section 9).

### Rollback (`supabase/parkle2_analytics_ingest_rollback.sql`)

Safe-disable only: revoke EXECUTE on the RPC. Ingestion stops; the direct
insert path is **not** reopened. Full object removal is included as
commented statements for a deliberate, manual abandon-before-revoke case.

## 3. Before / after

| | Before | After (fully deployed) |
|---|---|---|
| Who can write analytics | Anyone with the public API key, no session | A live authenticated session, via one RPC |
| Identity on rows | Any pid/name the caller invents | pid only when the v4 binding proves ownership; name from trusted data |
| Validation | Two triggers: amount ceilings + pid format; everything else passes | Full allowlist validation of every field, plus the same triggers as a second layer |
| Rate limits | Per-pid 300 rows/10 min, keyed on a spoofable, nullable field | Per-user atomic limits on requests, rows and events; burst window; no global bucket |
| Duplicates | None: retries after a lost response double-count | Stable persisted batch ids, atomic dedupe; retries are no-ops |
| Reads / owner access | `parkle2_ana_read`, owner-gated | Unchanged, verified by test |
| Player impact | — | None for gameplay: analytics stays silent, local and best-effort on every failure path. Analytics attribution changes as noted in section 8 |

## 4. Test results

Staging: PostgreSQL 17 + PostgREST 13.0.7 (production is PG 17.12; same
major, as with the earlier releases' envs), with the production analytics
surface recreated from definitions retrieved through the read-only
connection (the two triggers and the binding/session functions are the
verbatim production bodies; see `test-env/analytics-recreation.sql`).

- **Server battery: 53 passed, 0 failed** (`test-env/run_tests.py`,
  log in `test-env/test-run.log`). Covers: baseline exposure reproduced
  pre-release; unauthenticated/anon/no-session refusals; direct inserts
  refused for anon and authenticated after the revoke; a realistic
  21-event batch (every event family the game produces) fully accepted
  with values intact; spoofing attempts stored unattributed and the
  display name taken from trusted data; unbound sessions accepted
  unattributed; sequential and 6-way concurrent duplicates inserting
  exactly once; 51-row and >64 KB batches refused whole; a 22-case
  malformed-row battery all rejected with partial acceptance working;
  20 parallel requests stopping exactly at the 15/minute burst cap;
  daily row/event/request caps at their exact boundaries; no credential
  material in stored rows; saves/leaders/bindings untouched by the abuse
  battery; owner reads intact and non-owner reads refused; a simulated
  heavy legitimate day (414 unattributed rows in 9 batches) fully accepted;
  safe-disable refusing the RPC while keeping direct inserts closed;
  re-applying the migration restoring ingestion; metadata cleanup
  deleting only stale rows. Review-driven additions: an extreme
  negative amount is rejected per-row without poisoning its batch;
  booster combos carrying a paid-continue `rescue` (a real producer
  shape) are accepted while unknown combo tokens still reject; the
  guard trigger's per-pid ceiling is exercised directly (290 seeded
  attributed rows + 10 accepted = exactly 300, the next batch refused
  as rate_limited, never an exception); a bound pid with no leaderboard
  row stores no display name, and no payload name survives on any row
  (null, malformed and uppercase pids all store pname NULL — the
  validator never carries a payload name through; only the resolver
  writes one, from the leaders row); six concurrent duplicates are charged
  exactly once; the internal helper functions refuse direct calls from
  authenticated and anonymous clients; and the owner-read test runs the
  verbatim production reader (not a stub) against the real rows.
- **Client harness: 27 passed, 0 failed** (`tests/ana-ingest.js`, log in
  `test-env/client-test.log`): no
  session → zero network calls and an intact queue; live session → one
  RPC call with the session token, the batch persisted before
  transmitting, identical events folded with correct counts; accepted
  entries removed while an event queued during the upload survives;
  rate-limit response keeps the queue and the exact persisted batch;
  after a simulated restart the retry reuses the same batch id verbatim
  and duplicate-acceptance drains exactly the batched events. Review
  additions: rescue-tainted combos are batched verbatim; a failed flush
  followed by 600 events of queue churn loses nothing (acceptance
  removes nothing from the queue); an undeliverable (`bad_*`) batch is
  dropped and the next flush builds a fresh one; a batch that cannot be
  persisted aborts the flush with the queue intact.
- **Repo regression suites**: the quick tier on the final build
  (build `7f820a`, based on current main `d2faf5d`) matches a pristine
  current-main baseline suite-for-suite — the only difference is the new
  `ana-ingest` suite passing. The pre-existing arc-director failures
  (24 assertions) are byte-identical to baseline and untouched.

## 5. Integrity and capacity notes

- Client analytics are **telemetry, never authority**: nothing in this
  release (or before it) lets analytics affect purchases, balances,
  progression or rankings, and the new path preserves that separation —
  the RPC writes only to the analytics table and its two metadata tables.
- Raw retention: the dashboard aggregates from raw rows in the client and
  there are no server-side rollups, so raw rows are the reporting record.
  Recommendation: keep raw analytics for at least 180 days; revisit only
  with a rollup in place. **No historical data is deleted by this
  release, and no destructive cleanup is scheduled.** The only cleanup
  that ships is the metadata function above, unscheduled.
- Monitoring recommendations for after deployment: watch daily accepted
  rows and the rate-limit refusal count (both readable from
  `parkle2_ana_rate` / `parkle2_ana_batches`); alert if accepted rows drop
  to zero while the game is live (would indicate a broken client build),
  and if one user persistently sits at a cap (abuse or a stuck client).

## 6. Compatibility

- **Older web/Android clients** keep submitting to the table endpoint
  until the revoke; after it, their POSTs are refused and their local
  queue (capped at 500, silent backoff) simply never drains. Gameplay,
  saves, purchases and recovery are untouched — analytics was never on
  their critical path. There is deliberately no legacy ingestion path.
- **New client before the server migration**: the RPC 404s, the flush
  takes the standard backoff path, events stay queued. Safe in either
  order, but the planned order (section 9) avoids the gap entirely.
- The migration is additive and idempotent; the Frames/v4 migrations,
  CAPTCHA settings, ownership and recovery policies, purchases and
  gameplay are not modified by any file in this release.

## 7. Production schema preflight (checksums)

Retrieved read-only on 2026-12-31 / 2027-01-01 (`pg_get_functiondef`
md5 / length). Re-verify before applying anything; a mismatch means
production moved and the staging recreation must be refreshed first.

| Function | md5 | len |
|---|---|---|
| `parkle2_ana_read` | `bdadd2c575d818bf593f109532fba2435` | 703 |
| `parkle2_ana_read_v4_private` | `0d9376dcd1a60c6ccb84afb96806d36e` | 927 |
| `parkle2_analytics_guard` | `50488179175d35f5c7cf5751d1261d38` | 2088 |
| `parkle2_v4_analytics_sanitize` | `e4b449cafb29381112f486317544c159` | 451 |
| `parkle2_v4_quota` | `87492d118df789a5c814fb866f015992` | 981 |
| `parkle2_v4_session_live` | `e8521786ec3c499b8476c9601350ace0` | 537 |
| `parkle2_v4_bound` | `9e83ecf5362975ed78581e28bdbf65ac` | 371 |
| `parkle2_v4_is_bound` | `2a67ce9b53623d153e2f2f2675af2f7a` | 215 |

(The staging recreation in `test-env/analytics-recreation.sql` embeds the
verbatim bodies of the two triggers and the binding functions from this
same retrieval.)

## 8. Remaining limitations and accepted risks

- **Per-user is not per-person.** Anonymous identities are free in this
  project (a known, previously accepted loophole), so a determined abuser
  can mint sessions to multiply the per-user caps. The release still
  removes the zero-cost, zero-identity firehose, forces every write
  through validation and attribution rules, and bounds each identity's
  damage; closing the identity loophole itself is a separate product
  decision, out of scope here.
- **Fail-closed validation.** A future game event type or booster key
  that is not added to the validator will be dropped server-side
  (counted as rejected) rather than stored. That is the intended
  direction for a security boundary, but it means analytics changes and
  validator updates must ship together.
- **Unbound players are unattributed.** Until a session establishes its
  v4 binding through normal play, its analytics land without a pid. That
  matches the pre-release reality for most rows (2,089 of 3,633 rows have
  no pid) and is the spec's chosen trade against impersonation.
- The guard trigger's per-pid ceiling (300 rows per pid per 10 minutes)
  remains in place as a second layer, and the endpoint mirrors it as a
  pre-check: a batch that would cross it is refused as rate_limited
  before any write or charge. Two same-account batches racing each
  other across the ceiling concurrently could still trip the trigger
  itself; the impact is self-scoped (the racing account's own batch
  rolls back, nothing is stored, no other player is affected) and the
  shipped client cannot do it (single-flight uploads, one success per
  5 minutes, 50 rows per flush).
- Submissions refused before validation (malformed batch id, malformed
  or oversized payload, folded events over the batch cap) consume no
  quota; an authenticated identity can spend RPC CPU on them without
  limit. They write nothing; accepted as a per-identity risk bounded
  by the platform's own request handling.
- The burst limiter is a fixed one-minute window: one window's
  allowance at the end of a minute plus the next window's at its start
  is 30 requests in about a second. The daily caps bound the total.
- If the (unscheduled) metadata cleanup is ever run, a client still
  holding a persisted batch older than the 30-day dedupe retention
  could re-submit it once. Batches drain on any successful contact and
  backoff caps at 6 hours, so this needs a device offline for 30 days;
  noted for the cleanup runbook.
- A batch persisted under one local identity and flushed after a cloud
  identity switch is submitted under the new account and stored
  unattributed (the binding check fails). No identity leaks; the
  events lose attribution silently.
- Two tabs of the same browser hold separate in-memory upload state and
  can each build a batch from the same queue; the server dedupes per
  batch id, not per event, so a two-tab race can double-count. The old
  path had the same property (and the save merge already duplicates
  queued events across tabs); accepted as a pre-existing limitation.
- A batch the server refuses as undeliverable (`bad_*`) is dropped with
  its events. Those refusal reasons are unreachable from the shipped
  client (verified against the batch shapes it can build); the drop
  exists so a future drift can never wedge the queue behind one batch.
- Restoring a stale manual backup code can re-queue events that were
  already sent (the code snapshots the queue). That is the backup
  system's pre-existing snapshot semantics, unchanged by this release;
  while the batch is still held, the restore's reload triggers the
  batch reconciliation and the copies are subtracted.
- A `bonus_claim` row carries elapsed milliseconds in `sec`; a claim
  modal left open for a very long time can push that one row past the
  per-row `sec` ceiling, and the row alone is dropped (its batch is
  still accepted). Pre-existing producer quirk, one low-value row.
- The migration's additive index builds under a brief write lock on
  the analytics table — milliseconds at the current ~3,600 rows;
  noted in case deployment is delayed until the table is much larger.

## 9. Deployment plan and recommendation

Order (do not swap steps 2 and 4):

1. **Preflight**: re-run the checksum queries in section 7; confirm the
   analytics table ACL/policies still match section 1.
2. **Server first**: apply `supabase/parkle2_analytics_ingest.sql` in the
   Supabase dashboard SQL editor. It is additive; nothing changes for
   live clients. Verify with a bound test session that the RPC accepts a
   small batch, and that `parkle2_ana_read` still answers for the owner.
3. **Client second**: merge this PR. New clients switch to the RPC;
   older clients keep using the (still open) direct path.
4. **Revoke last**: after the new build is confirmed live and submitting
   (check `parkle2_ana_batches` is growing), apply
   `supabase/parkle2_analytics_revoke.sql`.
5. **Post-deployment verification**: an unauthenticated POST to the table
   endpoint is refused; an authenticated direct insert is refused; the
   owner Data page loads and its aggregates match the pre-release
   baseline; a bound player's new events appear with pid and name.
6. **Rollback at any step**: apply the safe-disable file (ingestion off,
   nothing reopened) and investigate; the client tolerates it silently.

Recommendation: **approve and deploy in this order.** The release closes
a verified, reproduced exposure with staging evidence on both the server
and client sides, changes nothing about gameplay, saves, ownership or
recovery, and every step is reversible without reopening the hole.

## 10. Independent review

Two independent reviewers (database/application security; client
reliability/analytics accuracy) reviewed the finished implementation
and test evidence. Both raised release-blocking findings; every one was
fixed and then re-verified by a fresh reviewer before this report was
finalized.

Security review (3 blockers, all resolved and re-verified):
- An extreme negative `amount` reached the bigint cast before its range
  check and raised, aborting the whole batch uncharged. Bounds are now
  checked on the numeric value before any cast, with a mixed-batch
  regression test; the re-verification probed every numeric field with
  extreme, fractional and malformed inputs.
- The guard trigger's per-pid ceiling (300 rows per 10 minutes) was not
  mirrored, so attributed batches could trip it mid-insert and roll
  back their rate charge. The endpoint now pre-checks that ceiling per
  verified pid and refuses overflow as `rate_limited` before any write;
  re-verified with seeded multi-pid probes at the exact boundary.
- Display names could still arrive from the payload on rows whose pid
  was null or nulled. The validator now never carries a payload name;
  only the resolver writes one, from the leaders row of a verified pid.
  Re-verified with a 12-row mixed probe battery (zero payload names
  stored, legitimate leaders names intact).
- Also resolved from the same review: concurrent duplicates are charged
  exactly once (the batch claim now precedes the rate take, and a
  rate-limit refusal releases the claim — probed under a 6-way race at
  the caps), proto-key booster values are rejected by the validator,
  and the internal helper functions were proven non-executable by
  clients over HTTP.

Client review (2 blockers, all resolved and re-verified):
- Booster combos carrying a paid-continue `rescue` (a real producer
  shape) were rejected by the validator while the client treated the
  batch as accepted — a biased data loss. The combo allowlist now
  matches the producer's exact key space; re-verified by a full
  producer re-enumeration and a 35-case boundary battery.
- Queue cleanup after acceptance removed events by aggregation key and
  count, so queue churn (the 500 cap, merges, restores) could delete
  unsent events. The client was redesigned: a batch's source events
  leave the queue at build time and are held in the batch record, so
  acceptance removes nothing; a crash-window reconciliation covers the
  build/persist gap. Re-verified end-to-end, including a 600-event
  churn scenario and every save-merge route.
- Also resolved: a batch that cannot be persisted aborts the flush
  silently; a 401 retires the in-memory session copy; malformed queue
  entries can no longer wedge the flush.

Non-blocking observations from the reviews are either fixed or recorded
as accepted limitations in section 8.
