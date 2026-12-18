# Parkle 2

A mobile web puzzle game. Tap a vehicle to send it along its arrow into the parking lot, then the riders of its color walk out of the crowd and board it. Fill every vehicle before the lot runs out of spots.

## Play

Open `index.html` in a phone or desktop browser. The whole game is in that one file, with no downloads and no server.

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
