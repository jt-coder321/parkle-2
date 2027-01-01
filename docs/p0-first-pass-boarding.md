# P0 first-pass boarding: trace-backed correction

Base: main 30db3db35d45c7b65268023ed2749de8328e52e5 (build 642c65).

## Two distinct findings

The original first-pass audit reports 2 misses on level 150. Frame-level instrumentation of unmodified main establishes that these are false positives:
- Riders 46 and 47 were already beyond the actual gate end (+38.76 logical pixels).
- At frame 418, their distance progressed from +38.55 to +39.38; matching car 4 was full (8/8).
- Matching car 20 parked at frame 423, when the riders were at +43.56. The old test's sticky "seen" flag and artificial +44 crossing counted them as missed at frame 424 (+44.40).
- A car that parks after the rider leaves the opening cannot retroactively create a boarding opportunity. No gameplay change is needed for L150.

A corrected audit (physical gate boundaries, same legitimately eligible parked bus before and after crossing, true misses count even without a subsequent successful boarding) finds a real general defect. On L285, 412x760, frame 395, three riders (75,122,123) pass +36.57 to +39.02 with a parked Split Car 13 that still has room. Actual runtime trace:
- At time 6.336 the car is newly parked, 0/16; rider 72 at +36.57 boards.
- The next iteration is in cooldown. The ranking prioritizes *all* riders past +18.24 by sequence, but only permits bypassing cooldown past +27.36. Rider 73 at +24.91 has lower sequence than the three at +36.57 and wins the ranking. The loop breaks before looking at those truly urgent riders.
- The fix filters ineligible cooldown candidates before ranking them. The prior gate window, urgency threshold, capacity, group ownership, earlier-parked priority, Pull priority at due ticks, cadence and nAt denominator all remain unchanged. No board/layout, coin, save, drop or server change.

## Regression proof

- The two targeted cases added to fill-priority fail on main and pass after the fix: urgent ordinary riders and both halves of a Split Car board during cooldown; the nonurgent rider waits; earlier-parked priority is preserved.
- Corrected first-pass audit passes main's original L150 case, but fails main on the shorter L285 layout. An isolated test-only mutation that suppresses actual boarding emits genuine MISS events and exits nonzero, establishing the audit does not blindly pass.
- The new first-pass-small runner suite permanently exercises L285 at 412x760; the normal first-pass suite still runs all original levels. No global test has been removed.
- The first-pass metric now counts gate crossings and misses as they occur, rather than ignoring a missed rider who never boards. It excludes a bus that fills or becomes available only after the exit.

Scope: not a guarantee of perfect play on all 1,000 levels; the change addresses the shared dispatch ordering bug without changing generated level structure. Existing extended-release gate failures outside boarding remain visible and are out of scope.
