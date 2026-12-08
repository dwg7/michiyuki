# Continuous joints: one flight, one follow

A tour that is one journey — the New Chitose to Haneda flight — is written as nine `follow`
beats in a row, one per airway segment, and compiles to nine track shots. The shots do not
join. Measured on the compiled tour (1,449.7 s, 10 shots):

- Every track's speed profile starts and ends at rest: `speedProfile` pins its first and
  last samples to zero, so at each of the eight joints the camera slows from cruise
  (about 1,100 m/s) to a stop and sets off again. At an acceleration of 40 m/s² that is
  about 28 s and 15 km of slowing, and the same to speed up, at every joint.
- The lines meet exactly (0 m gaps at every fix) but their directions do not: the tangent
  mismatch at the joints is 29, 7, 40, 21, 0, 1, 22 and 83 degrees. Each segment is
  smoothed on its own (`smooth_m` looks no further than the segment's ends), so the corner
  at each fix survives whole into the compiled path.
- At cruise the camera stands about 40 km from its look-at point (10.4 km up, pitch 75°),
  so a direction snap of 40° moves the camera's standpoint by about 26 km in no time at
  all. The look-at point itself barely jumps (0 to 59 m); what breaks is the camera.

The Kawazu tour has none of this: it is one `follow` on one line, so its speed is planned
once and its line is smoothed once, across every corner. Three ways to give the flight the
same continuity:

## (a) One track at compile

Compile the connected follows into a single track, whose speed profile and smoothing span
the joints. Two ways to get there:

- *The compiler merges beats.* It would have to reconcile what each beat states on its
  own: `pace` (3 at the ends, 4 between), `smooth_m` (1,000 m, 3,000 m, the 200 m
  default), a `speed_mps` cap per beat, and the per-beat reports and eye chaining that
  hang off beat boundaries. The merge is a second follow compiler growing inside the
  first.
- *The plan writes one follow on one line.* The format already says a flight this way —
  the altitude and pitch profile survives whole, as `framing_at` keys at every fix (the
  keys at the joints already agree between segments; that is why the joints were put
  there). What stopped it was never the format: a follow samples its line every 5 m, and
  over an 850 km line the compiler's `Math.max(...speeds)` and `Math.min(...clearance)`
  spread some 170,000 samples into a call and overflow the stack. Behind that, the speed
  planner's first-index scans (`at`, `capAt` in `track-motion.ts`, `alongPath` in
  `shot-player.ts`) walk the path from its start for every sample: parsing the segmented
  script already takes 23 s, and one 223,000-point track would take minutes.

## (b) Carried speed across shots

A beat declares that it continues the one before; the compiler writes the agreed speed
into both shots (an entry and an exit speed), and the player plans each profile between
them instead of between rests. This removes the stop. It does not remove the direction
snaps — at a 40 km standpoint those are the larger break — and it makes the player's
timing a negotiation between shots, where today each shot is planned alone and can be
checked alone. A new pair of shot fields, and every reader of scripts must learn them.

## (c) Blending at play time (`join_s`)

Already in the format since 0.3.0: over a window centred on the joint the camera follows
a Hermite curve between the two shots' poses and speeds. The flight plan does not use it.
It would hide the stop, but the shots on both sides still plan to stop at the joint — the
window is capped at half of the shorter shot, and slowing from cruise takes longer than
that — the tour keeps its 1,449.7 s, and the curve the camera flies between two poses
40 km from their look-at point is a repair made while playing, not a plan made before.
michiyuki checks a camera before it plays it; a joint that exists only at play time is
the wrong place to fix a plan.

## Recommendation

(a), by the plan. Fix the compiler where it actually breaks — the two spread calls in the
follow compiler become loops, and the three first-index scans become binary searches
(the arc lengths they search are sorted; the results are the same) — and write the flight
as the one follow it is. No format change: no new fields, the schema untouched, and a
script compiled from segments still reads exactly as before.

What the single follow gives up is the per-segment knobs: one `pace` (4), one `smooth_m`
(3,000 m), no `speed_mps`. The cost is small, measured against the segmented plan: the
speed caps were the ground-flow limit (0.5 × pace × clearance) on seven of the nine
segments anyway — `speed_mps` bound only the departure (780 m/s) and the arrival
(2,100 m/s), and only mildly. What it keeps is everything the profile is made of: a
framing key at every fix, so the climb to FL340, the descent from Nasu and the pitch at
each fix are the plan's own, eased by the one follow across the whole route.

## Measured, after

The flight recompiled as one follow (pace 4, `smooth_m` 3,000 m, a framing key at every
fix), against the same DEM (Mapterhorn Japan Bridge, zoom 10, shift 2 m):

- 2 shots (the runway eye and one track of 184,624 points), **1,005.9 s** — 443.8 s less
  than the segmented 1,449.7 s. The packed script is 4,496,462 bytes (plain 10,348,324),
  smaller than the segmented one: the segments each carried their own run-back and lead.
- At the eight former joints the base point now passes at 477, 855, 403, 574, 1,081,
  1,090, 648 and 519 m/s (TURN, TOBBY, LARCH, MWE, PEONY, KAEDE, NZE, Boso). Between 2%
  and 98% of the route the speed never falls under 245 m/s; rest exists only where the
  profile is built to have it, at the runway and at touchdown.
- The bearing change over ±0.25 s at the former joints is 0.0 to 1.7 degrees (was up to
  83.1); the standpoint moves through them at flying speed instead of teleporting.
- `check()` reports no turning warnings and no diagnostics; the data edge is not
  checked, as before.
- Parsing the packed script took 22.9 s before the scan fix and 1.2 s after, with the
  same shots to the same durations — the binary searches changed no result, only the
  walking.
