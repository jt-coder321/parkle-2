# Recovery integrity follow-up — build 6374fc (candidate, not deployed)

Base: main 40ef4dad49c38e50505c492f3da4cdb7078bc0c0 (shipped build c2fcb2).
The approved first-open policy is **unchanged**. Its previously accepted ownership
risk remains: knowing an unclaimed historical PID can establish one first-open
binding per live authenticated UID. This patch is not an identity-policy change.

## Changes

* Both legacy adoption RPCs establish the existing claim hold before returning;
  even the old client cannot overwrite the archived save on its immediate retry.
* The new client does not retry a write until it retrieves the verified bound
  backup, validates it, merges it using the existing recovery merge policy
  (maximum progression/coins, union of unlocks; source-appropriate equipment),
  persists it locally, and acknowledges the hold. Recoveries interrupted by an
  outage, lost response, or failed persistence retry instead of discarding state.
  Rank-only bindings still work. The recovery proof no longer sends old codes,
  identity stamps or analytics queues. Regular post-recovery spends are not merged
  against historical balances.
* Replace the permanent 5 attempts per PID with a rolling 5 actual match attempts
  per UID+PID per 10 minutes (existing global 10 per UID/10 min remains). Previous
  lifetime totals are retained as audit counters, not a permanent lock. Executed
  eligible malformed and mismatched attempts are logged; denied/rate-limited
  requests do not add rows. Clients retry after 2 minutes rather than only once
  per page load.
* Arc Director test updates use the exact shipped board hashes, verified via
  isolated rebuild; older expectations predate the approved Split Car and board
  placement changes. New no-obsolete-belt assertions apply on each hand level.
  No generator or existing game board is changed here.

## Evidence

43/43 recovery-client assertions and 87/87 isolated PostgreSQL 17.12/PostgREST
assertions. The full HTTP fixture and the original live function bodies are in
`tests/legacy-recovery-db/` (synthetic data only). 13/13 targeted suites passed on the final build, including save, Flair,
backup/recovery, Arc Director, level snapshots and build drift. Hosted staging
DDL rehearsal succeeded in a transaction and was rolled back; a separate
read-only query verified all temporary objects were removed and the prior
staging adoption function restored. This was not a hosted positive Auth test. Browser visual suite is still red due to
older UI expectations and stale baselines; do not merge simply because this
candidate passes focused tests. The actual hosted Turnstile positive challenge
and signed native Android install are not certified by these tests.
Production has not been modified by this patch. No historical records are
updated by applying the SQL itself.

## Deployment gate (human-approved, DB first)

1. Recheck main, production schema/function hashes, RLS/EXECUTE grants, first-open
   setting, and historical save shape/retention. Ensure a protected point-in-time
   snapshot; compare counts and hashes, never print codes or player identifiers.
2. Run the exact SQL in a rehearsal with synthetic data. The migration refuses
   unreviewed execution or any drift from nine verified production function-body
   MD5s. On the **approved** database connection, set
   `parkle2.v4_recovery_integrity_reviewed = 'yes'` before running
   `supabase/parkle2_v4_3_recovery_integrity.sql`. One-time migration; do not
   rerun after application. Existing first-open config is intentionally not
   created or enabled by the patch.
3. Verify RPCs/permissions and claim-hold behavior. New and old client versions
   must be able to resume holds; do not clear holds manually. Then release the
   candidate client and test controlled accounts for purchases, coins, levels,
   and all four Flairs. Verify the service worker cache changes to v46.
4. If the client must roll back, leave the server hold in place: the previous
   client already resumes claim holds on later backups. If the SQL itself is
   unsafe, stop new adoptions (operator-reviewed temporary deny) without clearing
   existing holds, bindings, codes, or archived saves. Never reinstall the
   original unsafe immediate-write versions just to roll back. Use the prior
   protected archive for manual reconciliation of any already-established player
   found to have lost purchases; do not bulk-reset balances or overwrite saves.
5. Keep production CAPTCHA off until actual positive real-key hosted challenge
   and signed Android WebView install/upgrade tests pass and the release owner
   approves rollout. No production deployment is approved by this document.

The recovery merge retains the game's established one-time restore policy of
choosing the maximum coin count. It does not attempt to reconstruct transactions
from incomplete historical save snapshots. Concurrent ordinary writes by an
already-authorized account retain the previous cloud last-write semantics.
