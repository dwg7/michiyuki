# New Chitose to Haneda

Fly the real route as the aeroplane: off runway 01 at New Chitose
(RJCC), the big right turn to the south, up to FL340 down the Pacific
side of Tohoku, then down from Nasu across the Boso peninsula and
Tokyo Bay, onto runway 34L at Haneda (RJTT). 850 km in about 17
minutes; the real flight takes about 95.

The camera is the aeroplane. It does not look at the plane from
outside; it stands on the runway, rolls, climbs and descends, and the
ground goes by below.

## The route

RJCC — TOBBY — LARCH — MWE — PEONY — KAEDE — NZE (Nasu) — the Boso
coast — Kisarazu — Umihotaru — RJTT. The fixes are the airways Y10
and Y11, taken from flightplandatabase plans for RJCC–RJTT and from
passenger accounts of the flight (the right turn after takeoff, the
Pacific side of Tohoku, the turn in over the Boso peninsula, the
Aqua-Line and Umihotaru on final).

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
`smooth_m` 3,000 m, so the curvature the speed planner sees is the
airway's, not the densified line's vertex kinks. The per-leg knobs
are gone — the legs' own paces, smoothings and speed caps: the
speed caps were the ground-flow limit (0.5 × pace × clearance) on
seven of the nine legs anyway, and the altitude and pitch profile
survives whole, as a framing key at every fix.

## Measured (2026-12-09)

Compiled against the Mapterhorn Japan Bridge DEM at zoom 10, shift
2 m. 2 shots, 1,005.9 s in all (the segmented plan took 1,449.7 s).
`check()` reports no turning warnings and no diagnostics; the data
edge is not checked. The flight passes the fixes at flying speed —
the speed of the camera's base point as its gaze crosses each fix:

| Place | At (s) | Speed (m/s) |
| --- | ---: | ---: |
| On runway 01 (eye) | 0–4 | — |
| The turn point | 67 | 477 |
| TOBBY, 8,000 m | 143 | 855 |
| LARCH, FL340 reached | 178 | 403 |
| MWE, off Sanriku | 287 | 574 |
| PEONY | 397 | 1,081 |
| KAEDE, last fix at FL340 | 551 | 1,090 |
| NZE (Nasu), 5,500 m | 735 | 648 |
| The Boso coast, 2,600 m | 876 | 519 |
| Touchdown on 34L | 1,006 | 0 |

Between 2% and 98% of the route the speed never falls under
245 m/s; the only rests are the runway at the start and the
touchdown at the end, where the profile is built to have them.

The compiled script is written packed (`"packed": "delta1"`):
10,348,324 bytes plain, 4,496,462 bytes packed — one track of
184,624 points, each with its speed, lead and drop, delta-encoded
on a stated quantum. The demo site plays the tour by loading this
file on its own (the site's copy under `docs/tours/` is updated
separately); the plan and the script here are the tour.
