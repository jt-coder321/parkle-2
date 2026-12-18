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

## Build

The game is written in parts under `src/`. Run `python3 build.py` to put them together into `index.html` (and `tests/game.js` for the tests).

## Tests

From `tests/`, run `npm install`, then:

- `node run3.js`: a bot plays levels (set `LV=1,4,9` for chosen levels)
- `A=1 B=120 node solve.js`: checks each level can be won with no boosters
- `node shop.js`: coin shop checks
- `node shot.js W H LEVEL MODE`: draws a screenshot

## Notes

- Coins come only from playing. No ads and no real-money purchases.
- Saves stay in the browser on the device.
