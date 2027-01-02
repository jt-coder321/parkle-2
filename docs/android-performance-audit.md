# Android/WebView performance and resource audit

Scope: current main at 4bf4856f17cee145d0123bdd0831f193957505e3
(build 0f5175). This patch is limited to the web game used by Android
and mobile browsers. No gameplay rules, levels, artwork, shop goods, save
schema, Supabase, APK signing or deployment settings are changed.

## Confirmed and fixed

1. **Temporary 3D split-car materials.** Opening a split, dropping a dim car
   on level change, or replacing a dim group removed the mesh but did not
   dispose the per-mesh material clones. Three.js material disposal is
   explicit. Track only the owned clones, including clones overwritten
   by subsequent paint changes, and release them once on each removal path.
   Do not dispose shared geometry or paint, change the dim opacity, change
   pool capacity or change the opaque rebuild behavior.
2. **Hidden board redraw on Home.** Home has its own opaque background and
   video. Returning from a game retained the last board; the frame loop
   continued drawing its canvas and 3D scene even though the board could
   not be seen. Skip only the board paint when state is title and the
   title overlay is visible. The frame heartbeat, animation clock, HUD,
   update/recovery checks, pregeneration, artwork loading and store exhaust
   demo remain on their existing paths. Pause, win, loss and visible
   gameplay are unaffected.

## Regression evidence

- `tests/renderer-lifecycle.js`: real vendored Three.js geometry/material/
  instancing and an isolated counting renderer. The old code fails material
  release on opening a split. The fixed code exercises 80 churn cycles
  including recolor, kind change, and removal: 2,565 clones allocated and
  disposed, no duplicate/shared disposals, pool remains bounded.
- `tests/renderer-home-browser.js`: real Chromium at 390 and 744 CSS px,
  DPR 2, synthetic local seed and blocked remote requests. Three repeated
  home/game round trips per viewport, active board draws, zero hidden
  board drawImage calls, continuing frame heartbeat and animated exhaust
  shop previews, same level/max/coins/hat/owned items, zero page errors.
  The original main failed with 1,326 extra canvas drawImage calls during one 24-frame observation at Home. The patch reduced that count to zero. Counts measure draw calls, not complete GPU frames or battery savings.
- Both tests are registered in the regression runner and therefore included
  in existing quick and browser CI. Build drift and player-data privacy
  checks pass; mural asset retained byte-for-byte.

## Native Android follow-up (not changed by this PR)

The source wrapper calls WebView.onPause/onResume, unregisters its network
callback on destruction and handles fold-size config changes. It does not
explicitly dispose the WebView after removing it from its parent on
onDestroy; delayed Handler callbacks and asynchronous probe completion can
also retain or act on an Activity after destruction. It has no
onRenderProcessGone recovery path for actual WebView renderer termination;
web JavaScript recovery alone cannot recover a killed renderer.

Treat these as a separate native APK lifecycle release: guard async
completions and cancel queued callbacks, dispose only the dead WebView,
implement bounded renderer-replacement recovery without clearing formats,
cookies, local storage or native saves. Validate the offline fallback,
save transfer, CAPTCHA, same signing identity, fold/unfold, background/
resume, repeated Activity recreation, and a forced renderer termination on
a test APK before publishing. Issue a signed build only after owner
approval. This environment has no Android SDK/emulator/device, so no
native implementation, real RAM/FPS/thermal claim or native release is
certified here. Profile Android renderer/native PSS with adb dumpsys meminfo
and frame timing on an installed test APK as a separate acceptance step.

Branch protection activation also remains pending GitHub owner
verification; the workflow checks are available, not necessarily enforced
at merge by repository rules yet.
