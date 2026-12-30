# Hotfix record — Endless rank hidden in Ranks panel (Dec 29, 2026)

Shipped straight to main on J's order (Dec 29, 2026, 8:35 PM PT): Endless is
not live (Coming Soon only), so its rank board must not show. J's refinement
the same minute: hide it, do not remove it — the Endless board code and data
paths stay in the game, ready to unhide the day Endless goes live. This PR is
the record; the code is already live.

- Main commits: d3f9353 (version.json), b105853 (index.html)
- Build: b8c61e (was c01dae). index.html 5,147,482 bytes (90 bytes smaller).
- Base tree: the c01dae tree (parkle-2-apron line: 3b2574 + spin hotfix src).
  The copy used for this ship rebuilt to exactly c01dae before the edit, so
  the shipped file is c01dae + this one change and nothing else. Only
  index.html + version.json were pushed; src/ on main is unchanged.

## The change (one line, src/p_mech.js, leaderMenu template)

The `∞ Endless` tab button (`data-a="ldendless"`) is no longer rendered in
the Ranks panel's tab row, so the Endless view is not visible and cannot be
reached. Everything underneath is untouched: the `ldendless` view handler,
`loadLeaders()`' endless guard, `ldMode`, and all Endless mode code, save
fields, and Coming Soon placements elsewhere in the game. The panel now
shows the Levels board with the single ★ Levels tab and no dead buttons;
the panel already defaulted to Levels (`ldMode='levels'` on open).

Unhide path: restore the one button in the leaderMenu template.

## Verification

- Suites (base tree, final build): savecompat, save-fuzz, hud-budget,
  hotfix-smoke (A/C2/C1, 0 failures), build-drift — all PASS.
- Headless boot of the built game: zero page errors; Ranks opened from the
  title screen shows only the ★ Levels tab (zero `[data-a="ldendless"]`
  elements in the DOM) and the real board (Tin 220, ViVi 209, Jonathan 167,
  Glolunasky 147, Crazy Carl 68, Elaine 60 — fetched read-only; the probe
  save carried no leaderboard name and all non-GET requests were aborted).
- Live Pages bytes verified byte-identical to the shipped build (sha256
  17e2b2d17aab…) and boot-probed the same way with the same result.
- Screenshots: ~/workspace/parkle-preview/endless-hide/ranks-no-endless.png
  (built game) and ranks-no-endless-LIVE.png (live bytes).
