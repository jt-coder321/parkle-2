# Parkle 2 regression tests

## Commands

Install pinned dependencies:

```sh
npm ci --prefix tests
cd tests && npx playwright install --only-shell chromium
```

Run from the repository root:

```sh
node tests/run.js --quick
node tests/run.js --browser
node tests/run.js --full
node tests/run.js --all
node tests/run.js --list
node tests/run.js --only=save-fuzz,shop
```

The runner first checks that committed `index.html` and `version.json` match a fresh
temp build. Only after that passes does it run `python3 build.py` to refresh the
gitignored `tests/game.js`, so a stale committed build cannot be masked.

## CI tiers

- Pull requests and pushes to `main`: quick regression plus browser smoke/visual.
- Nightly and manual workflow dispatch: full 1,000-level regression.
- Browser screenshots and visual metrics are uploaded as CI artifacts.
- Level-check JSON is uploaded when a level job fails.

Quick includes build drift, save compatibility and fuzz/property checks, analytics,
Arc Director/open-loop checks,
shop, backup/restore, leaderboard, settings scroll, victory, deterministic level
snapshots, and levels 1-60 plus every 10th level. Full replaces the sampled level
check with all 1,000 levels.

## Browser and visual checks

The browser suite uses a 390x844 phone viewport, a seeded save, seeded randomness,
manual animation-frame stepping, reduced motion, stubbed Supabase requests, and pinned
Fontsource Fredoka/Nunito files served in place of Google Fonts. Pinning the production
font families keeps text layout identical across local machines and CI runners; without
it, OS fallback fonts caused double-digit visual diffs on GitHub's Ubuntu image.
It opens Shop, Settings, Leaderboard, and What's New, plays and restarts level 29,
wins level 1 with the bot, checks victory Next, page/console errors, unexpected
external requests, and horizontal overflow.

Visual baselines for home, shop, settings, leaderboard, gameplay, and victory live in
`tests/visual-baselines/*.jpg.b64`. They are downscaled JPEGs stored as text so they
can move through the repository's text-file tooling. Current screenshots are written
to `tests/artifacts/` for inspection and CI upload.

## Updating snapshots

Only update snapshots for an intentional generation, layout, mechanic, or visual
change, and review the resulting diff/screenshots before committing:

```sh
node tests/run.js --update-snapshots
```

That updates `tests/level-snapshots.json` and the visual baselines. Do not update
snapshots merely to make an unexplained failure pass.

## Manual scripts

`node tests/run.js --list` names the older exploratory scripts that CI does not run.
Several only log diagnostics, generate screenshots, require arguments, or duplicate
an enforced suite. They remain available for debugging, but a green CI run does not
claim they ran.

## Save safety

Never lose player progress: keep the `parkle2` key and web address, only add save
fields, merge saves instead of overwriting them, and set unreadable saves aside.
Save compatibility and fuzz suites are required in every quick/full run.

## Arc Director and open-loop telemetry

Levels 41-60 carry label-only arcs over unchanged hand-set boards; levels 61+
run authored five-level arcs: Discover, Play, Twist, Relief, Finale,
with every 10th level as a district Gate. `tests/arc-director.js` checks the
41-60 label/preview matching with board-hash proof of no generation change,
61-80 prototype roles/combos, preview matching, anti-repeat rotation, and local win-to-next telemetry counting/merge
safety. Telemetry is aggregate and local-only; it is not sent to Supabase.

## Queue and loop color groups (Dec 21)

Jonathan's rules: with two roads the left line finishes before the right road sends anyone; each road's line
stands in color groups (a short stray run only where one rider didn't fit); every rider stepping onto the loop walks to
its own color group, never faster than a brisk walk (1.5x the 150 px/s road pace = 225 px/s), so the loop stays color-grouped. Not in `run.js` yet: they fail on the build before the fix.

```sh
node tests/queue-groups.js                         # generated queue of levels 1-300, about 3 minutes
node tests/queue-loop-live.js                      # plays 11 levels for 30 s each, about 1 minute
node tests/loop-motion.js                          # speed cap, riders frozen while the loop turns, bunching (SQ=6 SP=24)
node tests/winrate-compare.js origin/main .        # random-tap win rates per tier, old vs new, levels 11-200
```

His older crowd rules still apply: run `line-order.js`, `motion.js` and `first-pass.js` too.
