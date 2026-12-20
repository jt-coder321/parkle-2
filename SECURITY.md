# Security walkthrough

## Signing key (critical, rotate)
An Android keystore and its password were committed to this public repo, so
treat that key as compromised: anyone can sign an APK with the same identity.
Deleting the file does not un-publish it from history or clones.

Fix in order:
1. Generate a NEW keystore offline with a strong unique password. Back it up
   in a password manager, never in git.
2. Add GitHub Actions secrets: `PARKLE2_KEYSTORE_B64` (base64 of the new
   keystore), `PARKLE2_STORE_PASSWORD`, `PARKLE2_KEY_PASSWORD`,
   `PARKLE2_KEY_ALIAS`.
3. Ship the web backup-code prompt first (existing players only; it repeats
   each session until the code is copied). Keep `android:allowBackup="true"`
   until migration is done. Progress must never be erased.
4. Hold the new-key APK release: the Android workflow is manual-dispatch
   only and publishing requires explicitly checking `publish_apk`. Merging
   to main must not publish an APK during the migration window.
5. Only after the prompt has been live long enough, publish the new-key APK
   in a separate reviewed change. Android rejects updates signed with a
   different key, so reinstall may be required; the backup code restores
   progress (merge, never overwrite).
6. Optionally rewrite git history to purge the old keystore. This breaks
   existing clones/PRs and does not undo exposure, so rotation matters more.

## Supabase
The publishable key in the page is public by design; RLS is the boundary.
Never put a service-role/secret key in client code or this repo.
Apply `supabase/parkle2_hardening.sql` in the SQL editor after review.
Leaderboard/analytics rows are client-claimed, so treat levels/counts as
untrusted: cap, never-lower, rate-limit, and aggregate server-side.

## Process
- Protect `main`: require PR, required Regression checks, no force-push.
- Pin third-party Actions to full commit SHAs; Dependabot proposes updates.
- Run secret scanning / push protection in GitHub settings.
- Review dependency and workflow diffs like code; tests execute repo code.
