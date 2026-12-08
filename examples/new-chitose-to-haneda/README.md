# New Chitose to Haneda

Fly the real route as the aeroplane: off runway 01 at New Chitose
(RJCC), the big right turn to the south, up to FL340 down the Pacific
side of Tohoku, then down from Nasu across the Boso peninsula and
Tokyo Bay, onto runway 34L at Haneda (RJTT). 850 km in 24 minutes;
the real flight takes about 95.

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
- `plan.json` is the director plan: one eye on the runway, then nine
  follows, one per leg.
- `shots.json` is the compiled shot script. Compile it with:

```sh
node cli/michiyuki.mjs compile examples/new-chitose-to-haneda/plan.json \
  -o examples/new-chitose-to-haneda/shots.json --pack \
  --dem "https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y}" \
  --dem-zoom 10 --dem-shift 2
```

## Why it is built this way

**Segments.** One follow of the whole route overflows the compiler:
a follow samples its line every 5 m, and the compiler takes
`Math.max` over the samples' speeds, which overflows the call stack
somewhere under an 850 km line. Legs of at most about 180 km compile
fine, and the joints sit at fixes where the height and pitch keys
agree, so the flight is continuous.

**Pace and smoothing.** At pace 1 the flight took 8,427.8 s: a
follow plans its speed from rest to rest at each joint, under limits
set for a camera near the ground. The plan sets `pace` 3 on the
departure and the arrival and 4 in between (acceleration scales with
pace squared, the vertical-bend speed limit with pace), and
`smooth_m` 3,000 m on the long legs, so the curvature the speed
planner sees is the airway's, not the densified line's vertex kinks.

## Measured (2026-12-09)

Compiled against the Mapterhorn Japan Bridge DEM at zoom 10, shift
2 m. 10 shots, 1,449.7 s in all. `check()` reports no turning
warnings and no diagnostics; the data edge is not checked.

| Shot | Seconds |
| --- | ---: |
| On runway 01 (eye) | 4.0 |
| Departure: takeoff, the right turn, to 1,800 m | 109.8 |
| Climb: out over the Pacific, to 8,000 m at TOBBY | 94.0 |
| Tohoku 1: up to FL340 by LARCH | 61.4 |
| Tohoku 2: cruise to MWE, off Sanriku | 130.8 |
| Tohoku 3: cruise to PEONY | 133.1 |
| Tohoku 4: cruise to KAEDE | 183.9 |
| Descent 1: KAEDE to Nasu (NZE), 5,500 m | 216.1 |
| Descent 2: on to the Boso coast, 2,600 m | 167.6 |
| Arrival: Tokyo Bay, Umihotaru, onto 34L | 349.1 |

The compiled script is written packed (`"packed": "delta1"`):
12,209,051 bytes plain, 5,274,527 bytes packed — nine legs sampled
every few metres over 850 km, each with its speed, lead and drop per
sample, delta-encoded on a stated quantum. It parses to the same
path at every point. Even packed, it is not in the demo site's
single-file build yet: it would grow that file from about 2 MB to
about 7.3 MB, and whether it belongs there is the owner's call. The
plan and the script here are the tour.
