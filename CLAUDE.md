# Parkle 2: rules for every update

## Top priorities (Jonathan's words, Dec 19)

These come before every update, push and PR:

1. "never ever let progress be erased, verify progress isn't damaged or lost before push/merge"
2. "always make sure the game is playable and there's no jarring text issues like previously where it took up the screen to prevent you from seeing the crowd and queue and cars and parking spots"

## Checks to run before every push or merge

Run `node tests/run.js --quick` first: it runs every enforced suite (saves, levels, HUD, snapshots). After an intentional level change, refresh baselines with `node tests/level-snapshots.js --update` and `node tests/run.js --update-snapshots` (the visual part needs Playwright Chromium).

### 1. Progress is never lost

- Run `node tests/savecompat.js` and `node tests/save-fuzz.js`. Both must pass.
- If anything touches saving, loading, the save key, the save format or where the game is served from:
  - Add a case to `tests/savecompat.js` that loads a save from the current live build into the new build and checks that the level, coins, boosters, owned items and leaderboard name all survive.
  - Remember that the browser copy and the APK copy keep separate saves. Never change the save key or the page address without a migration that keeps the old save.
- After shipping, open the live site (https://jt-coder321.github.io/parkle-2/) with an existing save and check that it still shows the same level and coins.

### 2. The game stays playable and nothing covers it

- Run `QUICK=1 node tests/checkall.js` (CI runs it too) and, before a release, the full `node tests/checkall.js`. Every level must be winnable without boosters, with no errors in the flat or 3D look.
- Run `node tests/hud-budget.js` and `node tests/readability.js`. No sentence-length text may sit over the board during play.
- Then look at the live site on a phone-sized screen (412 x 915), in a level, before reporting: the crowd, the queue, the vehicles and the parking spots must all be visible, with no tip, banner or pill covering them.

## Other notes

- Another session also pushes to this repo: fetch and rebase before pushing.
- `tests/research.js` measures difficulty: random tapping, a greedy player, winning openings and how soon a loss follows the fatal move.
