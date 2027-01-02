# Regression gate maintenance

The Release integrity job runs before quick, browser and scheduled full-level
regression jobs. CI runs the complete quick tier across four parallel partitions (core, arrows, hidden-cars, levels); the stable Quick regression status passes only if every partition passes. Unclassified new quick tests default to core. Android release and manual visual-refresh workflows run the
same non-mutating build-drift and player-data checks before release work. The
local runner fails closed on either integrity check, even with --only.

These workflow checks do not install GitHub branch protection. To make the
checks merge-blocking, the repository owner must require Release integrity,
Quick regression and Browser smoke and visual on main (and disallow bypass
where appropriate). GitHub Pages branch-based deployment still follows main.

The old visual baselines predate the approved home, menu, route, HUD, shop,
victory and scenery changes. The phone smoke suite now uses synthetic test
accounts, current protected RPC responses and the actual current menu routes.
The reference images are refreshed from a real browser run with all network
traffic stubbed; visual thresholds are unchanged. The one-time streak notice is
marked acknowledged in this returning-player fixture so it cannot obscure the
home screenshot. Dedicated notice tests must continue to cover its own flow.

Current Endless is a locked continuous-traffic prototype, not the retired
fixed-wave design. The updated tests verify deterministic boards, actual
solver inputs, phase milestones, exact rider/seat accounting, mode isolation,
and one-time reward credit. They do not certify a public Endless launch.

Arrows retains the jitter solver checks below and including level 500,
straight-pose and overlap checks above level 500, and verifies visible
blocked movement and route clearance for disagreements in the straight
sample. The separate movement-clearance suite still exercises actual taps and
full routes. No level generation, physics, economy, or production data is
changed. The only shipping UI change expands the compact Settings toggle's
pointer hit area back to 44px without changing its visual appearance.
