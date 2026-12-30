# Hotfix record — boards submit: streak/weekly fields never wrote (Dec 29, 2026)

Shipped straight to main (hotfix pattern): version.json commit 112c231,
index.html commit 6b6ef0d. Build ec57cc (was c4e9d7), app v5.56.
Src change lives in ~/workspace/parkle-2-submitfix (src/p_mech.js,
tests/boards.js); main's src is untouched, per the #150/#151/#153 pattern.

## Symptom
J's live test: beat level 168 on the boards build — his row updated
167 -> 168 but streak stayed 0, week_levels 0, week_key ''. Same zeros
for every player.

## Root cause (live-proven, not inferred)
The three columns added by the Dec 29 dashboard SQL (streak, week_levels,
week_key) carry NO insert/update privilege for the `authenticated` role.
Privileges on parkle2_leaders are column-scoped: the original columns
(id, name, level, updated_at) are writable, the new three are not. Any
client write naming a new column is refused with 42501
"permission denied for table parkle2_leaders".

Evidence chain (DiagTest identity, exact client-shaped requests):
- Live parkle2_submit is (p_level, p_name, p_pid) — the extended call
  404s (PGRST202, hint names the real signature), as designed.
- Widened pre-read works (SELECT covers the new columns).
- Wide upsert -> 403/42501. PATCH {level} alone -> 200.
  PATCH {level, streak} -> 42501. Column-scope proven both ways.
- Old 3-param RPC -> 200, writes level only (security definer).
- The shipped client's designed degrade (level-only retry) therefore
  landed levels and silently dropped streak/week, and lbSent recorded
  them as sent. Stub tests passed because the stubs modeled writes as
  table-level all-or-nothing; the live grant gap is column-level.
- Counting is not implicated: trackBoardWin fires inside win() itself
  (p_game2.js), independent of the Next button (Victory -> Home counts).

## Client change shipped (defense in depth, build ec57cc)
sbUpsert gains a last-resort step: if every direct write is refused, the
level lands through parkle2_submit with the exact 3-param payload the
live function accepts, instead of throwing into the 30s retry loop.
tests/boards.js gains the matching case (extended 404 + all direct
writes refused -> legacy call lands the level). Suites: savecompat,
save-fuzz, hud-budget, build-drift, boards, hotfix-smoke (A/C2/C1) pass.
Live bytes verified byte-identical + boot probe clean (__p2build ec57cc).

## REQUIRED dashboard step (the actual fix for the three fields)
Run once in the Supabase SQL Editor:
  grant insert (streak, week_levels, week_key),
        update (streak, week_levels, week_key)
    on public.parkle2_leaders to authenticated;
No client change is needed after this: the already-live client writes
all fields via its wide upsert on the next submit (forced submits run
whenever Ranks opens; the never-lower guard maxes against the stored
row, so values self-heal). Until it runs, streak/week stay 0 while
levels keep landing — that is expected, not a new bug.

## Cleanup owed
One DiagTest row (id e05ebe99-ef00-44ac-baf5-81daaab25d94, level 62)
from this diagnosis sits on the board; delete it from the dashboard.
No other test rows were created.
