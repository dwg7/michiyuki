# New Chitose to Haneda

Fly the real route as the aeroplane: off runway 01L at New Chitose
(RJCC) — a take-off roll on the runway itself, rotation 1,300 m down
it — the big right turn to the south, up to FL340 down the Pacific
side of Tohoku, then down from Nasu along the Boso coast and across
Tokyo Bay, onto runway 34R at Haneda (RJTT): a 3-degree glide,
touchdown about 400 m past the landing threshold, and a roll-out to
a stop on the runway. 850 km in about 18 minutes; the real flight
takes about 95.

The camera is the aeroplane. It does not look at the plane from
outside; it stands on the runway, rolls, climbs and descends, and the
ground goes by below.

## The route

RJCC — TOBBY — LARCH — MWE — PEONY — KAEDE — NZE (Nasu) — the Boso
coast — down the peninsula's west coast — west across the south of
Tokyo Bay — the right turn onto the 34R final (Umihotaru passes
about 1.3 km away, on the right) — RJTT. The fixes are the airways
Y10 and Y11, taken from flightplandatabase plans for RJCC–RJTT and
from passenger accounts of the flight (the right turn after takeoff,
the Pacific side of Tohoku, the turn in over the Boso peninsula).

The two ends are the runways the route actually uses, from
FlightAware track records (ADS-B derived) for JAL504 and ANA54 over
2026-12-05 to 2026-12-10: all twelve flights left New Chitose on the
01 runways (01L eleven times, 01R once), and on north-wind days nine
of ten landed at Haneda on 34R (one on 34L; the one south-wind day
both used runway 23). The tour used to land on 34L; it now lands on
34R, down the arrival those flights flew. Runway data (thresholds,
true bearings, lengths, the 34R landing threshold displaced 360 m)
is AIP Japan AD 2.12, cross-checked against OurAirports and
OpenStreetMap. `make-plan.py` carries the details and the sources.

## Files

- `make-plan.py` writes `plan.json`. The ground heights at the fixes
  in it are from the Geospatial Information Authority of Japan
  elevation API, read 2026-12-09; sea fixes are 0.
- `plan.json` is the director plan: one eye on the runway, then one
  follow over the whole route, with a framing key at every fix.
- `shots.json` is the compiled shot script. Compile it with:

```sh
node cli/michiyuki.mjs compile examples/new-chitose-to-haneda/plan.json \
  -o examples/new-chitose-to-haneda/shots.json --pack \
  --dem "https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y}" \
  --dem-zoom 10 --dem-shift 2
```

## Why it is built this way

**One follow.** The flight was nine follows, one per leg, and the
shots did not join: every track's speed profile starts and ends at
rest, so the camera stopped at every fix, and each leg's own
smoothing left the corner at each fix unsmoothed — up to 83 degrees
of direction snap, which at cruise (the camera stands some 40 km
from its look-at point) teleported the camera about 26 km. The legs
existed only because the compiler took `Math.max` over a follow's
samples, which overflowed the call stack somewhere under an 850 km
line. The compiler now finds its largest and smallest by loop, and
the speed planner's scans are binary searches, so the whole route
compiles as the one follow it is. The full comparison of the ways
to join shots is in `documents/continuous-joins.md`.

**Pace and smoothing.** At pace 1 the segmented flight took
8,427.8 s: a follow plans its speed under limits set for a camera
near the ground. The plan sets one `pace`, 4 (acceleration scales
with pace squared, the vertical-bend speed limit with pace), and
`smooth_m` 2,000 m — narrowed from the 3,000 m the flight used to
fly with, because a follow smooths its framing heights over plus
and minus `smooth_m`, and at 3,000 m the take-off roll and the
landing flare (a kilometre and a half of flat inside a climb or a
glide) were smoothed away: the camera was already 15–25 m up during
the roll, and floated through the flare. At 2,000 m
the airway's corners are still gentle enough that the speed planner
sees the airway, not the densified line's vertex kinks; the cruise
speeds stay in the band the 3,000 m plan flew, and the tour takes
about a minute longer.

**The runway ends.** Three plan-level choices make the ends fly
like an aeroplane, all documented in `make-plan.py`:

- The framing keys near the runways are calibrated against the
  compiled track (compile, read the track's heights back, correct
  the keys, again), so the smoothed profile — not the raw keys —
  is what meets the numbers: the roll flat on 01L, rotation at
  1,300 m, the 3-degree glide from 10 km out, the 34R landing
  threshold crossed on the 50 ft glide (the camera measures 23 m
  over it, the eye's height above the aeroplane), touchdown about
  400 m past it, a stop about 1,400 m past it.
- The keys name the line points they belong to, and the compiler
  places keys and samples the line in one measure, geodesic arc
  length. (It once placed keys by summing each leg in its own
  local frame while sampling in the first point's frame; over
  930 km and 7 degrees of latitude the two disagreed by about
  6.7 km, which put an earlier plan's last key past the runway,
  and this plan carried a correction until the compiler was
  fixed.)
- `max_ground_flow` is 12, not the default 0.5. The ground-flow
  limit (speed over height) is a near-ground camera rule; an
  aeroplane on a runway is at full speed at no height, so at 0.5
  the rolls would be capped at walking pace. At 12 the runway
  speeds come from the acceleration limit instead, and up high the
  limit never binds, so the cruise is unchanged.

## Measured (2026-12-10; recompiled 2026-12-11 after the arc-length fix)

Compiled against the Mapterhorn Japan Bridge DEM at zoom 10, shift
2 m. 2 shots, 1,069.3 s in all after the arc-length fix (1,063.6 s before it; the segmented plan took 1,449.7 s). Touchdown stays about 400 m past the 34R threshold, the stop 1,384 m past it, and the glide about 3.1 degrees; the fix table below is the 2026-12-10 compile's.
`check()` reports no errors and no turning warnings; the data edge
is not checked. Its three clearance warnings are the runway itself:
the eye on 01L (11.0 m over the ground), the take-off roll (7.2 m)
and the landing roll-out (5.1 m) — a camera on a runway is within
15 m of the ground by design. The flight passes the fixes at flying
speed — the speed of the camera's base point as it passes each fix:

| Place | At (s) | Speed (m/s) |
| --- | ---: | ---: |
| On runway 01L (eye) | 0–4 | — |
| Rotation, 1,300 m down 01L | 12 | 320 |
| The turn point | 60 | 467 |
| TOBBY | 153 | 709 |
| LARCH, FL340 reached | 203 | 348 |
| MWE, off Sanriku | 312 | 499 |
| PEONY | 418 | 1,039 |
| KAEDE, last fix at FL340 | 590 | 832 |
| NZE (Nasu), 5,500 m | 768 | 554 |
| The Boso coast, 2,600 m | 919 | 438 |
| Touchdown on 34R | 1,057 | 279 |
| At rest on 34R, 1,383 m past the threshold | 1,064 | 0 |

Between 2% and 98% of the route the speed never falls under
249 m/s; the only rests are the runway at the start and the
roll-out at the end, where the profile is built to have them.

The compiled script is written packed (`"packed": "delta1"`):
4,675,739 bytes packed after the arc-length fix — one track of
190,000 points, each with its speed, lead and drop, delta-encoded
on a stated quantum. The demo site plays the tour by loading this
file on its own (the site's copy under `docs/tours/` is updated
separately); the plan and the script here are the tour.
