# Restore all approved floor murals
Base: main d82b4342346eb47a6fa0983b95e4e0e670801342 (build 25925f). Candidate: build 154a39.

## Root cause and scope
The older floor renderer embedded a separate mapping covering only levels 1–300 and did not load the approved external mural module. Levels 301–1000 rendered subject icons instead. This mapping already existed before the P0 cache change (pre-PR 225). The latest approved 100 original SVG scenes and measured graffiti fits are still in src/p_murals.js and murals.js, both unchanged (Git blob 82ecee3c9b3e7a38ca70782269b3e4b248d03634).

Restore the exact 100-block map and graffiti strip/fit/45% opacity renderer from the approved PR 149 commit a3044737519bb717e8b685b5ac6c11f8ebf0ceb9. Restore the external module load and include it in the test bundle. Preserve the P0 serial decode/eviction and fallback path. Include the level in the background cache key so a reused background cannot show another level's art. No level generation, physics, saves, economy, or database changes; no original artwork changes.

## Evidence
- artwork-cache: every level 1–1000 maps to its original mural, all 100 blocks actually use 45% graffiti paint with contain-fit and booster clamp, plus level 307 and 1000. Missing-module fallback, decoder failure, stale callback, evicted backing-store and bounded cache pass. Peak controlled canvas backing-store 22.41 MiB.
- Browser comparison: Chromium independently decoded and rendered all 100 original blocks, plus levels 307 and 1000; exact PNG hashes match the historical approved renderer for all 102 cases.
- Built web game smoke: Chromium loaded murals.js (HTTP 200), drew the 1200x1800 mural at approved .45 alpha for levels 300, 301, 307, 501, 1000, 29; saved coins intact and no uncaught page errors.
- Targeted regression runner: 8 checks passed, zero failures (build drift, build, save compatibility, save fuzz, artwork cache, district juice, short boarding, level snapshots).
- Build drift now verifies index.html, version.json, murals.js and tests/game.js exactly against a clean rebuild. Artwork-cache regression remains part of the existing quick/full test runner.

No native-device/offline APK validation or production deployment performed. The web service worker already precaches murals.js; the original asset is unchanged. Test evidence is local Chromium, not live production.
