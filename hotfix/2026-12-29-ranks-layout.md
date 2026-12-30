# Hotfix record — Ranks panel layout: full names, bare levels, uncovered flame guide, no "You · " (Dec 29, 2026)

Shipped straight to main on J's orders from his phone screenshot of the live
boards build (Dec 29, 2026, 8:50 PM PT; the "You · " removal added 9:12 PM PT).
This PR is the record; the code is already live.

- Main commits: 3240ead (version.json), da0e706 (index.html)
- Build: 8c1bd2 (was ec57cc). App version v5.56. index.html 5,161,414 bytes.
- Base: build ec57cc exactly (boards 387d99 + Endless hide + Houston c4e9d7 +
  the boards submit fix). Shipped AFTER the submit fix landed, per the
  priority note; the combined build was re-verified to contain the spin
  reset, the boards (streak/week), the hidden Endless tab (zero `ldendless`),
  the Houston win screen, and the submit fix's legacy path. Only index.html +
  version.json were pushed; src/ on main is unchanged (pre-existing drift).
  Full source lives in the parkle-2-ranks-final worktree
  (src/p_mech.js, src/p_head.html).

## The changes (Ranks panel only; no save fields, no submit changes)

1. Names no longer truncate (src/p_head.html, CSS scoped to the Ranks modal —
   leaderMenu now passes class "pmc ranks"): the name column takes its width
   from the level column (78px → 48px), the streak chip (76px → 58px), the
   row gaps/padding, and the card's side padding (33px → 16px) — never from
   the rank badge. Name column is now 190px at 412px wide (was 84px),
   168px at 390px, 138px at 360px; names up to the game's own 16-char cap
   render in full at 412/390 ("Glolunasky", "Crazy Carl" verified live).
   Name font 18px → 17px inside Ranks rows.
2. "Lv " removed (src/p_mech.js): board rows and the player's own row show
   the bare level number (220, 209, …).
3. Flame guide fully visible on one screen: rows compacted (min-height
   64px → 44px, tighter gaps/margins, tabs 48px → 40px, footer buttons
   60px → 54px — all Ranks-scoped) and the "Streak flame colors" guide is a
   fixed 6-column grid, exactly two rows. Measured overflow of the panel
   body: 137px → 0 at 412×915, 208px → 0 at 390×844, and 0 at 360×840;
   the guide's bottom edge sits above the Back/Play footer everywhere.
4. "You · " prefix removed (src/p_mech.js, J: "I don't need to see you next
   to my name, highlight is enough"): the player's own row — board row and
   offline own row — shows just the name; the gold `.you` highlight is
   unchanged. Verified with a seeded save (all backend traffic blocked):
   the own row reads "Jonathan" with the highlight, and the built file
   contains zero "You · " strings.

## Verification

- Suites (final tree, final build): savecompat, save-fuzz, hud-budget,
  hotfix-smoke (A/C2/C1, 0 failures), build-drift, boards (22 checks) —
  all PASS.
- Headless harness with the REAL board payload (read-only fetch; probe save
  nameless, all non-GET traffic aborted, nothing submitted): Levels and
  Week views at 412×915, 390×844 and 360×840 — no truncated names, no "Lv"
  in any row, panel overflow 0, guide fully above the footer.
- Live Pages bytes verified byte-identical to the shipped build (md5
  b2d1b91c…) and boot-probed from the live file itself: build 8c1bd2, zero
  page errors, Ranks shows Tin 220, ViVi 209, Jonathan 167, Glolunasky 149,
  Crazy Carl 68, Elaine 60 with the full guide visible.
- Screenshots: ~/workspace/parkle-preview/ranks-layout/ (ranks-final-levels.png,
  ranks-final-week.png, ranks-final-ownrow.png, ranks-LIVE-levels.png,
  ranks-LIVE-week.png).
