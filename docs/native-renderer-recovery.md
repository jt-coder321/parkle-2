# Native Android renderer lifecycle and recovery

This PR is independent of the web renderer optimization. It changes no web
assets, gameplay, levels, artwork, auth RPCs, database rows or release keys.

## Behavior

- Normal teardown detaches and destroys the current WebView on the UI thread,
  invalidates queued operations, unregisters the connectivity callback, and
  ignores stale callbacks. The bounded connectivity probe holds weak
  Activity/view references and disconnects even on error.
- On Android API 26+, onRenderProcessGone retires the failed view rather than
  using or reloading it. If the Activity is resumed, create a new WebView and
  open Home (bundled fallback if offline). If paused, wait for resume.
- At most two automatic replacements are allowed in a rolling 60 seconds
  within an Activity lifetime. Further deaths show a native manual retry
  screen. Manual retry resets the budget; it never clears stored data.
- The existing WebView cookie settings, native save/session/device bridge,
  first-install built-in export, home import/reload and same-origin navigation
  rules remain. Interrupted/invalid exports cannot overwrite a meaningful
  pending snapshot; new progress continues to be backed up by the native mirror.
  Replacements have no call to clear cache, cookies, storage or preferences.
  Only committed progress is guaranteed; the interrupted in-memory puzzle
  attempt is not resumed. Devices below API 26 retain existing OS behavior.
- The separate offline/online retry flow retains the two network retries.

## Test gate

Local: Java recovery-policy test (12 assertions), Java source syntax parsing.
The environment has a JDK compiler module but no Android SDK, emulator or KVM.
The Android lifecycle CI workflow compiles the release wrapper without
signing, builds a separately named debug-signed .nativeqa variant and its
platform-only instrumentation, and runs an API 34 emulator test. The QA
activity uses only bundled fixture pages and synthetic preferences.
It triggers actual renderer death using the Android documented test URL,
checks Home and offline recovery, retained local/native data, stable device
identity, third-party cookie configuration, stale callback fencing, retry
budget, explicit retry, pause/resume and Activity teardown/reopen.
No production signing secrets are used or APK release published.
Passing the emulator gate remains necessary before merge; it is not evidence
of actual Fold hardware performance or production CAPTCHA success.

## Before publishing an APK

1. Confirm hosted compile and renderer crash instrumentation passes.
2. Test a production-signed candidate internally, retaining the existing
   signing identity; exercise existing save upgrade, both directions of
   offline fallback, production Turnstile and cloud restore with a test account.
3. On Fold: fold/unfold, rapid background and resume, Android memory pressure,
   repeated activity recreation, long-session play. Capture renderer/native PSS,
   CPU/frame timing, and observe durable saves after genuine renderer death.
4. Do not publish until owner approves the separate release.
