# Hotfix record — Daily Spin retune + Dec 29 reset + two-a-day + pause Rewards (Dec 29, 2026)

Shipped straight to main on J's order (Dec 29, 2026, 6:49 PM PT) after the
player report that a tap on the Daily Spin paid 2 coins because holding did
nothing. This PR is the record; the code is already live.

- Main commits: 608dc8b (version.json), 253578d (index.html)
- Build: c01dae (was 3b2574). index.html 5,147,572 bytes.
- Base tree: the rolled-back 3b2574 tree (parkle-2-apron-main); src/ on main is
  unchanged (still a58d6c-era) — only index.html + version.json were pushed.

## What changed (all inside the built index.html)

1. Spin retune (src/p_game2.js SPIN_TUNE): chargeMs 900 → 2000, minPower
   0.18 → 0.45; maxVel/holdVel/decel/decelVar unchanged. Confirmed failure
   mode: charge saturated at 0.9 s and a tap's 0.18 power landed in narrow
   deterministic bands (2 coins 45% modal at a 0.2 s press). Simulated with an
   exact replica of the spinMenu physics, 40k trials per profile: the new
   tuning gives near-uniform outcomes at every hold length, EV 13.2–15.3
   (full power 14.38 vs original 14.67), jackpot ≈ 7.9% at full power.
2. One-time reset (src/p_sound.js load path): if save.spin is '2026-12-29' and
   save.spinReset is unset, the day's spin state is cleared once and
   save.spinReset=1 is recorded (additive, merge-safe; max() in mergeSave).
3. Two spins a day (J, 6:52 PM PT): up to 2 spins per calendar day, at least
   12 h apart (SPIN_GAP). New additive fields save.spinN (per-day count) and
   save.spinAt (last-spin ms). Legacy saves with only save.spin count as 1
   used. Rewards row and spin screen show short labels only ('2 free today',
   '1 free left', 'Next spin in 11h 59m', 'Spin 1 of 2' / 'Spin 2 of 2').
4. Pause menu (J, 7:00 PM PT): How to Play entry replaced with 🎁 Rewards,
   opening pauseRewardsMenu() — one screen, no scroll: Daily Spin prize chips
   computed from PRIZES (100 · 1/12, 20 · 1/12, 10 · 4/12, 4 · 2/12, 2 · 4/12)
   plus Win / Free (supply drop) / Route / Momentum / Goals / Mastery / Tasks /
   Bonus coin minis, all read from the code. Clean Win is stamp-only (pays no
   coins) and is not listed as a coin reward. howToMenu() itself is untouched;
   Settings still routes to it.
5. Reward badge (J, 7:02 PM PT): red dot on the pause Rewards entry while
   giftReady() (spin ready, or the pre-existing supply-drop ready state). The
   matching dot on the HUD hamburger (#btnPause) already existed in the live
   build and needed no change.

## Verification

- Suites in the base tree, all pass: savecompat, save-fuzz, hud-budget,
  build-drift, daily-spin (updated to the new design), hotfix-smoke
  (A/C2/C1, 0 failures).
- Headless save scenarios: Dec 29 save gets its spin back exactly once
  (reload does not re-grant), Dec 28 save untouched, 12 h gap enforced, third
  spin blocked, day rollover resets the count — 20/21 harness checks green;
  the one red was a wrong expectation in the harness itself (it asserted the
  time since the spin; the game correctly showed time until unlock).
- Screenshots (parkle-preview/spin-hotfix-dec29/): badge on/off in both
  locations, Rewards panel fits one screen (scrollHeight 780 = clientHeight
  780), no How to Play entry in pause.
- Live: Pages serves build c01dae; live index.html blob SHA matches the
  shipped build (9368ba27); live bytes boot headless with canvas + __p2 and
  zero page errors.
