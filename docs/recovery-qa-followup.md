# Recovery release QA follow-up (draft, no deployment)

## Evidence and scope
- The original level-150 first-pass alarm was caused by measuring a crossing at
  +44 instead of the actual end of the gate (+38.76), with a bus that only parked
  after the two riders passed the gate. The new test requires the same eligible
  parked bus at both sides of the actual gate boundary, honors fill priority,
  and counts misses even when a rider never boards. 740 boarded / 0 eligible
  missed opportunities across the six original levels. Deliberately mutating
  the test-only game to skip riders still fails the oracle (2,643 misses).
  Fill-priority and line-order tests passed. Gameplay code is unchanged.
- All 30 visual reference screens were captured from the exact unchanged base
  client (build c2fcb2), then compared against the recovery candidate (6374fc)
  on the same phone viewport. The browser fixtures were updated for the shipped
  menu, Ranks, compact objective/task and streak HUD, request, and win designs;
  direct test setup dismisses stale overlays and resets independent frontier
  replay state. The candidate passed all 30 visual checks and all smoke
  assertions, with no page errors, console errors or unexpected external requests.
  The original image-diff thresholds remain unchanged. Screens were visually
  inspected; this validates parity with the existing app, not a new redesign.
- Nine unrelated failing quick suites reproduce on the exact base client:
  bonus-minigame, daily-spin, vehicle-capacity, menu-redundancy, car-lights,
  endless, endless-escalation, home-redesign, polished-menus. Wave-arrival also failed on the base solely because an assertion depended on
  a removed source comment; its corrected test checks the actual guard, all
  census and drop-off behaviors passed. The arrows suite still times out;
  earlier sampled high-level checks reproduced arrow/path mismatches on the
  base and candidate (not a complete 1,000-level certification). Do not
  remove safety assertions or force a game behavior change to make CI green.
- Android isolated debug upgrade CI builds baseline and candidate APKs with a
  test-only application ID suffix, debug signing and INTERNET permission removed.
  It must not be taken as signed production install or real online WebView proof.
  No previous release APK is replaced, and no signing secrets are used.

## Actual hosted CAPTCHA positive check (owner-operated)

On an ordinary computer that can reach the official Cloudflare SDK, from this
branch, install test dependencies and Chromium:

```
npm ci --prefix tests
cd tests
npx playwright install chromium
cd ..
```

Set `PARKLE_STAGE_URL`, `PARKLE_STAGE_PUBLISHABLE_KEY`, and
`PARKLE_REAL_TURNSTILE_SITE_KEY` locally to the owner-controlled staging values.
Do not paste keys into PR comments or logs. The script refuses the shipped
production URL, secret keys, and dummy Turnstile keys. It starts a private
loopback server, opens a new headed browser and creates a synthetic identity
only, never the owner's real player data. The real widget must allow the
loopback hostname. Run:

```
node tests/captcha-real-manual.js
```

Open Settings -> Player code -> Verify cloud access, and complete the real
challenge if asked. The harness checks no startup signup, actual provider
responses, exactly one token-bearing signup accepted by staging Auth, and a
successful credential-free backup preserving synthetic progress and all four
Flairs. It does not simulate or solve a CAPTCHA. It leaves only synthetic
staging test records, which may be removed by the staging owner after review.
No positive result is claimed until this script passes on a real network.

Keep PR #207 in draft. Do not deploy to production until the release owner
reviews remaining gates, the hosted positive check, the application upgrade
results, and new regression evidence. The accepted first-open recovery policy
is unchanged.
