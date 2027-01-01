# Parkle 2

A mobile web puzzle game. Tap a vehicle to send it along its arrow into the parking lot, then the riders of its color walk out of the crowd and board it. Fill every vehicle before the lot runs out of spots.

## Play

- **In a browser (iPhone or Android):** https://jt-coder321.github.io/parkle-2/ . After the first visit it also works offline. To keep it on your home screen, use the browser's Add to Home screen.
- **Android app:** download `parkle2.apk` from the latest release: https://github.com/jt-coder321/parkle-2/releases/latest/download/parkle2.apk . It plays offline, and updates itself from the web version when online.

Progress saves on your own device. The shared leaderboard needs no account.

The whole game is in `index.html`, with no downloads and no server.

## How shipping works

- GitHub Pages serves `index.html` from the `main` branch, so every push updates the web link.
- `.github/workflows/android.yml` builds a new APK on every push that changes the game or the app, and attaches it to a new release.

## Keeping players' progress safe

Every update must keep every player's progress, in the browser and in the app. The rules:

- Never change the web address (`https://jt-coder321.github.io/parkle-2/`). Each address keeps its own save, so a new address starts players from level 1.
- The save always lives under the `parkle2` key. Fields are only ever added, never renamed or removed. Bump `SAVE_V` in `src/p_sound.js` and add a step there if a field's meaning has to change.
- Saves from different places (the app's own copy, the spare copy, a backup code, the claude.ai save) are merged with `mergeSave`, never written over: the further level, the most coins, every level beaten and every item owned all survive.
- A save that can't be read is set aside under `parkle2.unreadable.*`, never overwritten.
- In the app, the game also writes the save to the app's own storage (`ParkleNative`), shared by the web copy and the built-in copy.
- Players can copy a backup code from Settings and restore it anywhere.
- Run `node tests/savecompat.js` before every push. It must say "all passed".

## Level arcs

Levels 1-60 are hand-set; from level 41 they gain label-only five-stop arcs
(Discover, Play, Twist, Build-Up, Finale/Gate) derived from their existing
mechanics and tier, with boards and difficulty unchanged. From level 61, the
Arc Director runs authored five-level arcs (Discover, Play, Twist, Relief,
Finale) with rotating mechanic
families (Market, Beltworks, Ferry Pier, Old Town) and a district Gate every
10th level. The HUD names the role/focus, and the victory sheet previews the
exact next level. Local aggregate telemetry tracks win-to-next conversion,
Next-tap timing buckets, quit-after-win, and starts/wins/fails/restarts by role;
it stays on the device and is included in the hidden analytics export.

## Checking every level

- `node tests/checkall.js` builds each of the 1000 levels once and, on every CPU core at once: proves it can be won without boosters at its real middle-loop size, plays it in the flat look and with a 3D stand-in (catching crashes), and checks no vehicle drives over another vehicle, a garage, a barrier or the belt. About 7 minutes on 4 cores; it used to take over 40 minutes across separate scripts.
- `QUICK=1 node tests/checkall.js` checks levels 1-60 and every 10th level in about a minute. CI runs this before building the APK.
- `A=100 B=200 node tests/checkall.js` checks a range. Results are saved to tests/checkall.last.json.

## Adding a What's new entry

Claude or Muse: add one entry at the top of `NOTES` in `src/p_mech.js`. No HTML or CSS needed; Sunny Cards styles it automatically and the top entry gets the NEW badge.

```js
{version:'2.6',date:'Dec 19',category:'layout',title:'Short title',body:['One change','Another change']},
```

Categories: `layout`, `victory`, `home`, `levels`, `fix`, `leaderboard`, `polish`, `music`, `settings`, `look`, `riders`, `challenges`, `shop`, `news`. Each category supplies its icon and color. An unknown category falls back to sparkles on orange, and an optional `icon:'🚀'` overrides the category icon. Long titles and body text wrap; the page scrolls vertically only.

Shop, Leaderboard and Settings use the same Sunny Cards system. New shop items come from the data in `src/p_shop.js` (`SHOP_BOOST`, `LOOKS`) and style themselves; new settings toggles are one `swRow(...)` call with a `SET_CATS` color; leaderboard rows are generated. No new CSS needed for a new item, toggle or player.

## Build

The game is written in parts under `src/`. Run `python3 build.py` to put them together into `index.html` (and `tests/game.js` for the tests).

## Tests

Install pinned test dependencies once with `npm ci --prefix tests`, then use the same
entrypoint locally and in CI:

- `node tests/run.js --quick`: build drift, save compatibility/fuzz, analytics,
  Arc Director/open-loop, shop,
  backup, leaderboard, settings, victory, level snapshots, and sampled levels.
- `node tests/run.js --browser`: phone-viewport smoke and visual regression. First run
  also needs `cd tests && npx playwright install --only-shell chromium`.
- `node tests/run.js --full`: quick suites plus all 1,000 levels.
- `node tests/run.js --list`: enforced suites and manual/ad hoc scripts not run by CI.

See `tests/README.md` for CI tiers and snapshot updates. Before every push, the save
suites must pass; never change the save key or remove/rename save fields.

## Notes

- Coins come only from playing. No ads and no real-money purchases.
- Saves stay in the browser on the device.
