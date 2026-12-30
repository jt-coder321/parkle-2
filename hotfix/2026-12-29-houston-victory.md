# Houston Victory screen (Dec 29, 2026)

Shipped on J's order (Dec 29, 2026, 8:15 PM PT: "ship the Houston one
immediately and merge it") after he approved the design preview exactly as
shown ("that Victory one is perfect"). This PR carries the built files; the
source change lives in the apron-main working tree, same pattern as PR #151.

- Build: 94490b (was c01dae). index.html 5,148,074 bytes.
- New sibling file: win-houston.webp (801,114 bytes), the approved art
  (680x848, same framing as the existing 680x850 victory backdrops).

## What changed

1. src/p_game2.js, right after pickWin(): a guarded loader preloads
   'win-houston.webp'. Only if the image actually loads does it push a
   matching pair into the rotation — WIN_DESIGNS gains
   {k:'houston', hero:'❤️', scene:'🚌 ❤️ 🚌', label:'Houston heart'} and
   WIN_BG gains 'win-houston.webp'. Selection is untouched: pickWin() picks
   over WIN_DESIGNS.length, so once loaded Houston is picked like any other
   design (never twice in a row, same as the rest). If the file is missing
   or fails, nothing is pushed and the game behaves exactly as before.
2. The art ships as a sibling file, NOT embedded: base64 would have added
   ~1.07 MB to index.html (live file 5,147,572 bytes; push ceiling measured
   between 5,150,040 passing and 5,206,236 HTTP 413). The built index grew
   by only 502 bytes (the loader snippet).
3. Purely cosmetic: no save fields, no save writes for art selection
   (rotation state stays in sessionStorage, as before), no gameplay, HUD,
   or text changes.

## Android note

The APK workflow copies only index.html into the app's offline assets.
When the next APK is built, win-houston.webp must be copied next to it or
the app copy simply never shows this backdrop (the guard makes that safe,
just absent). Not done here; no APK was published with this change.

## Verification

- Baseline first: the unmodified tree rebuilt byte-exact c01dae.
- Suites in the base tree, all pass: savecompat, save-fuzz, hud-budget,
  build-drift, hotfix-smoke (A/C2/C1, 0 failures), victory (VM slice still
  sees the original 10 designs; the loader no-ops without a browser Image).
- Headless boot of the built game, zero page errors: after load the
  rotation holds 11 designs with 'houston' last; forcing the pick renders
  the win screen with data-design="10" and background win-houston.webp,
  panel/labels/buttons identical to the approved preview.
- Fallback check: the same build served WITHOUT win-houston.webp boots
  with zero page errors and the rotation stays at the original 10 designs.
- Live: Pages bytes verified identical to the merged build (index.html,
  version.json, win-houston.webp), and the exact live bytes boot headless
  with the Houston screen reachable.
