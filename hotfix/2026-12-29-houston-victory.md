# Houston Victory screen (Dec 29, 2026)

Shipped on J's order (Dec 29, 2026, 8:15 PM PT: "ship the Houston one
immediately and merge it") after he approved the design preview exactly as
shown ("that Victory one is perfect"). This PR carries the built files; the
source change lives in the parkle-2-houston-ship working tree, same pattern
as PR #151.

- Build: e833c0 (was b8c61e). App v5.56. index.html 5,148,218 bytes.
- New sibling file: win-houston.b64 (1,068,152 bytes) — the approved art
  (680x848 WebP, 801,114 bytes raw) base64-encoded, the same encoding the
  embedded victory art already uses.

## Rebase note

The first attempt (PR #152, build 24735c) was based on c01dae; while it was
being prepared, the Endless-rank hotfix (build b8c61e) landed on main and
the PR conflicted. This build was rebased onto b8c61e: the diff between
this index.html and b8c61e's is exactly the five Houston loader lines plus
the build hash, so the Endless-rank fix is fully preserved. PR #152 was
closed unmerged and superseded by this PR.

## What changed

1. src/p_game2.js, right after pickWin(): a guarded loader fetches
   'win-houston.b64' at boot. Only after the decoded image really loads
   does it push a matching pair into the rotation — WIN_DESIGNS gains
   {k:'houston', hero:'❤️', scene:'🚌 ❤️ 🚌', label:'Houston heart'} and
   WIN_BG gains the data URL. Selection is untouched: pickWin() picks over
   WIN_DESIGNS.length, so once loaded Houston is picked like any other
   design (never twice in a row, same as the rest). If the file is missing
   or fails, nothing is pushed and the game behaves exactly as before.
2. Why a sibling file: embedding the art in index.html would have added
   ~1.07 MB (live file ~5.148 MB; push ceiling measured between 5,150,040
   passing and 5,206,236 HTTP 413). Why base64 text and not the raw .webp:
   the ship pipeline (push-files) only carries UTF-8 text, and base64 is
   how all the existing victory art is stored anyway. The built index grew
   by only 736 bytes over b8c61e (the loader snippet).
3. Purely cosmetic: no save fields, no save writes for art selection
   (rotation state stays in sessionStorage, as before), no gameplay, HUD,
   or text changes.

## Android note

The APK workflow copies only index.html into the app's offline assets.
When the next APK is built, win-houston.b64 must be copied next to it or
the app copy simply never shows this backdrop (the guard makes that safe,
just absent). Not done here; no APK was published with this change.

## Verification

- Baselines first: the c01dae tree and the b8c61e tree each rebuilt
  byte-exact before any change was applied.
- Suites on the final tree, all pass: savecompat, save-fuzz, hud-budget,
  build-drift, hotfix-smoke (A/C2/C1, 0 failures), victory (the VM slice
  still sees the original 10 designs; the loader no-ops without fetch).
  One hotfix-smoke run under heavy box contention failed C2/C1 on
  browser-infrastructure timeouts only (scenario A passed); solo re-runs
  passed all three scenarios in ~90 s.
- Headless boot of the built game, zero page errors: once the fetch lands
  the rotation holds 11 designs with 'houston' last; forcing the pick
  renders the win screen with data-design="10", class win-houston, and
  the Houston backdrop, panel/labels/buttons identical to the approved
  preview (screenshot: parkle-preview/houston-victory/
  victory-houston-live-e833c0.png).
- Fallback check: the same code served WITHOUT win-houston.b64 boots
  with zero page errors and the rotation stays at the original 10 designs.
- Live: Pages bytes verified identical to the merged build (index.html,
  version.json, win-houston.b64), and the exact live bytes boot headless
  with the Houston screen reachable.
