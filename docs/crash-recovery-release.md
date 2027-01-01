# Automatic crash recovery (client only)

Base: main 2013cd7575c204cbf19e7a3514b01202de1f5afc / build 211476, after PR 221. Candidate: 6bf7ce.

- A confirmed fatal exception in the core frame (update, transition, rendering, or preparation) stops future frame scheduling and attempts one clean page reload. The early startup setup is guarded as well. An ordinary error or rejected background promise does not force a reload.
- During a fatal stop, input and new persistence/backup/leaderboard/analytics work are gated. The ordinary home/restart action is not used because it writes in-memory state. Work already committed before the exception is not undone; unfinished level actions may need to restart.
- Recovery is limited to one automatic attempt per tab/session in ten minutes; storage failure or a repeated failure exposes a static Restart game button. The guard is acknowledged only after a successful frame at the visible home screen and retained for the cooldown. No credential/cache/save clearing or production DB changes.
- Crash diagnostics are sanitized categories (crash:frame, crash:startup, crash:home, crash:blocked), compatible with the existing authenticated analytics RPC allowlist. In-flight analytics preserve the durable idempotent batch so it can be retried in the new runtime. No legacy direct analytics insert is restored.
- Native renderer/process death, a totally blocked JS thread, or loss of the entire local device storage cannot be recovered by JS running in the affected page. Existing normal app startup returns to home; no new APK or native code is included.

## Evidence

The base was rebuilt byte-for-byte against the shipped build code and the generated index/test file Git blob hashes. The four source files were three-way merged; no gameplay/level/rider generation source or database SQL is changed. A new service worker cache namespace allows a coherent offline bundle.

Focused local suites passed: savecompat (32), save-fuzz (31), recovery (52), legacy-recovery-integrity (43), analytics-ingest (46), HUD-budget (84), readability (53), name-filter, rider-conservation, all four Flair suites, and build drift. The main and candidate quick runs stopped on the same 24 Arc Director assertions; no baseline was rerecorded. Browser fault injection runs entirely against loopback and blocks every external request (synthetic player only).

No independent device/native WebView run or full level sweep is claimed. Keep existing production security ownership, analytics and CAPTCHA configurations unchanged. Rollback: revert this client change, rebuild generated files and use a new service worker cache namespace; never undo security migrations or reset player storage.
