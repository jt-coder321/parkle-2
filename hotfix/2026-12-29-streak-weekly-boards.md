# Streak + Weekly boards (Dec 29, 2026)

Shipped on J's order (Dec 29, 2026, 8:30 PM PT: "ship and merge"), on top of
live build b8c61e (spin hotfix c01dae + the Endless-tab hide). This PR carries
the built game (index.html + version.json), the same artifacts-only pattern as
the Dec 29 hotfixes; main's src/ drift is pre-existing. Full source and tests
live in the parkle-2-boards worktree (src/p_mech.js, src/p_sound.js,
src/p_game2.js, src/p_game3.js, src/p_head.html; tests/boards.js,
tests/savecompat.js cases 17-19).

- Build: 387d99 (was b8c61e). App version v5.56.
- Database first (parent ran it in the dashboard before this merged):
  parkle2_leaders gained streak, week_levels, week_key, the never-lower
  guard was extended to them, and a (week_key, week_levels) index added.
  All 7 existing rows verified at 0 / 0 / '' before the client shipped.

## What changed (all inside the built index.html)

1. Streak tracking (src/p_mech.js stkTick/trackBoardWin, src/p_sound.js
   stkInit): a streak is levels beaten in one continuous sitting. In a
   level or on its win screen is playing; pause, menus, a hidden tab and a
   closed app freeze the clock; more than 10 frozen minutes ends the run.
   A loss never ends a streak. Only first-time wins count, the same
   no-farming rule coins use (win()'s frontier flag). New additive save
   fields: stkCur, stkBest, stkAt. Merges: the most recently active copy
   decides stkCur; stkBest maxes. Boot ends a run whose last active moment
   is 10+ minutes old, best kept.
2. Weekly board (save fields wkKey/wkN): levels beaten per calendar week,
   Monday start (weekKey() = the week's Monday, local YYYY-MM-DD). The
   count belongs to its key; a new week resets it. Merges keep the later
   week's pair whole.
3. Ranks panel: the bottom tab row is replaced by ONE switcher at the top
   (the design J approved in the week-view preview): ★ Levels / 📅 Week.
   There is no Endless tab (the b8c61e hide is preserved and extended: the
   whole tab row is gone). Levels rows gain a flame chip: an SVG flame in
   the streak's tier color (1-9 orange, 10-19 red, 20-29 gold, 30-39
   yellow, 40-49 green, 50-59 teal, 60-69 blue, 70-79 purple, 80-89 pink,
   90-99 white, 100+ rainbow gradient; no streak = grey flame + dash) plus
   a "Streak flame colors" guide. Tapping the Level / 🔥 Streak headers
   sorts the board; the note line follows the sort. Week view: "Week of
   Mon …" + "Levels beaten this week · Resets Mon", a Player / This week
   header, counts only from rows whose week_key is the current week (else
   dash), sorted by count.
4. Submit (per the scout spec, db-spec.md): sbUpsert(name, level, streak,
   wkLevels, wkKey). The board function has no matching overload, so the
   extended RPC payload takes its designed HTTP 404 into the direct-upsert
   fallback, which pre-reads level,streak,week_levels,week_key and maxes
   level and streak always and week_levels only within the same week (a
   new week replaces). save.lbSent's skip-guard now records and compares
   {l, s, w, wk, n} so a streak-only or weekly-only gain still submits.
   sbList selects the new columns and the panel maps them through
   (Firestore branch got the same fields for parity).
   Degrade, second line of defense: if the widened read or upsert fails
   (a table without the columns), sbUpsert retries with the exact
   pre-boards level-only calls and sbList retries its old select, so the
   level submit/list survives an un-migrated table and never spins.

## Verification

- Suites (base tree): savecompat (incl. new cases 17-19: pre-boards save
  defaults, warm/stale streak on load, weekly-pair merge), save-fuzz,
  hud-budget, build-drift, hotfix-smoke (A/C2/C1, 0 failures) — all pass.
  Adjacent: sb.js leaderboard, daily-spin, name-prompt, victory — all pass.
- New tests/boards.js, all passed: weekKey Monday mapping (incl. year
  boundary); streak grows across quick wins; replays count for neither
  board; 5 frozen minutes keep a streak, 11 end it (best kept); first win
  after the gap starts at 1; stale week reads zero and rolls over on the
  next win; RPC payload carries all five values; skip-guard holds when
  nothing changed and submits on a streak-only gain; fallback merge maxes
  and week-replaces correctly; both degrade paths land the level; mixed
  old/new list rows pass through.
- Screenshots (parkle-preview/boards-build/): the built game at 412x915 —
  real board data (Tin 220, ViVi 209, Jonathan 167, Glolunasky 148, Crazy
  Carl 68, Elaine 60, every flame a dash: the honest day-one state), plus
  demo-fixture shots proving the tier colors (rainbow at 132 down to the
  grey dash), the streak sort, and the week view (stale-week row dashed).
  The Ranks panel shows no Endless tab in any shot. Harness save carried
  no leaderboard name and all non-GET backend traffic was aborted; the
  board still has exactly its real rows.
