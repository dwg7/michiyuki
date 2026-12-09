#!/usr/bin/env python3
"""Build plan.json for the New Chitose to Haneda flight tour.

The camera is the aeroplane. It stands on runway 01 at New Chitose (an
eye at 45 m above sea level), then follows the whole route as ONE
follow: the departure (climb out, the big right turn, up to 3,000 m),
the climb and cruise down the Pacific side of Tohoku at FL340, and the
descent from Nasu across the Boso peninsula and Tokyo Bay onto runway
34L at Haneda.

Why one follow: the flight used to be nine follow segments, and the
shots did not join -- every track's speed profile starts and ends at
rest, so the camera stopped at every fix, and each segment's own
smoothing left the corner at each fix unsmoothed (up to 83 degrees of
direction snap, which at cruise moves the camera's standpoint some
26 km in no time). The segments existed only because the compiler took
Math.max over a follow's samples, which overflowed the call stack
somewhere under an 850 km line; the compiler now loops, and its scans
are binary searches, so one line compiles (documents/continuous-joins.md,
measured 2026-12-09). The joints sat at fixes where the height and
pitch keys agree, so the one follow's framing_at keys are the segments'
keys laid end to end; where a joint's two pitches differ (Boso: the
descent says 62, the arrival 72), the later segment's pitch wins, so
the change is eased over the leg before it instead of snapped at it.

A follow's framing height is over the ground under the camera, so each
key below is the target altitude minus the ground at that fix
(Geospatial Information Authority of Japan elevation API, read
2026-12-09; sea fixes are 0): turn point 92, MWE 116, PEONY 734,
KAEDE 428, NZE 218, Boso coast 5, Kisarazu 3, Haneda 4.

The route is the real one (airways Y10/Y11; flightplandatabase plans
for RJCC-RJTT and passenger accounts): TOBBY, LARCH, MWE, PEONY, KAEDE,
NZE. The real flight takes about 95 minutes; the tour takes about 20.

What the one follow gives up is the per-segment knobs: one pace (4),
one smooth_m (3,000 m), no speed_mps cap. Two knobs made the segmented
flight fit, and both mostly survive: `pace` scales a follow's limits
-- acceleration with pace squared, the vertical-bend speed limit with
pace -- because the subject is an airliner, not a car; `smooth_m`
(3,000 m) rounds the line's corners over kilometres: the airway is
smooth, and the curvature the speed planner sees should not be the
densified line's vertex kinks. The speed caps were the ground-flow
limit (0.5 x pace x clearance) on seven of the nine segments anyway;
speed_mps bound only the departure and the arrival, and only mildly.
Measured 2026-12-09: the segmented plan took 1,449.7 s in 10 shots
with a stop at every fix; this plan is measured in the README.
"""
import json, math, pathlib

def densify(pts, step_km):
    out = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        dlat = (b[1] - a[1]) * 111.0
        dlng = (b[0] - a[0]) * 111.0 * math.cos(math.radians(a[1]))
        n = max(1, math.ceil(math.hypot(dlat, dlng) / step_km))
        for i in range(1, n + 1):
            out.append([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n])
    return out

def index_of(line, pt):
    return min(range(len(line)), key=lambda i: abs(line[i][0] - pt[0]) + abs(line[i][1] - pt[1]))

RJCC = [141.6923, 42.7752]
TURN = [141.8000, 42.8000]
TOBBY = [141.7600, 41.9187]
LARCH = [141.7985, 41.5032]
MWE = [141.1574, 40.8089]
PEONY = [140.8729, 39.8327]
KAEDE = [140.4561, 38.3457]
NZE = [140.0358, 36.7827]
BOSO = [140.4200, 35.6000]
KISARAZU = [139.9300, 35.4000]
UMIHOTARU = [139.8750, 35.4620]
FINAL = [139.8150, 35.4750]
RJTT = [139.7697, 35.5355]

# The legs of the route, as they were when they were segments: waypoints, the densifying
# step, and the framing keys (waypoint, target altitude, ground there, pitch). The legs
# now only contribute their points and their keys to the one line and the one follow.
LEGS = [
    ([RJCC, [141.6900, 42.8150], [141.6860, 42.8600], [141.7450, 42.8750], TURN], 3.0,
     [(RJCC, 45, 20, 80), (TURN, 1800, 92, 74)]),
    ([TURN, [141.7900, 42.3500], TOBBY], 8.0,
     [(TURN, 1800, 92, 74), (TOBBY, 8000, 0, 75)]),
    ([TOBBY, LARCH], 8.0,
     [(TOBBY, 8000, 0, 75), (LARCH, 10363, 0, 75)]),
    ([LARCH, [141.4500, 41.1500], MWE], 8.0,
     [(LARCH, 10363, 0, 75), (MWE, 10363, 116, 72)]),
    ([MWE, PEONY], 8.0,
     [(MWE, 10363, 116, 72), (PEONY, 10363, 734, 72)]),
    ([PEONY, KAEDE], 8.0,
     [(PEONY, 10363, 734, 72), (KAEDE, 10363, 428, 72)]),
    ([KAEDE, [140.2500, 37.5500], NZE], 8.0,
     [(KAEDE, 10363, 428, 72), (NZE, 5500, 218, 65)]),
    ([NZE, [140.2000, 36.0000], BOSO], 8.0,
     [(NZE, 5500, 218, 65), (BOSO, 2600, 5, 62)]),
    ([BOSO, [140.1500, 35.4700], KISARAZU, UMIHOTARU, [139.8300, 35.4650], FINAL, [139.7850, 35.5050], RJTT], 3.0,
     [(BOSO, 2600, 5, 72), (KISARAZU, 900, 3, 62), (UMIHOTARU, 350, 0, 58), (FINAL, 130, 0, 55), (RJTT, 19, 4, 50)]),
]

line, keys = [], []
for wps, step, leg_keys in LEGS:
    part = densify(wps, step)
    if line:
        assert part[0] == line[-1], "the legs must meet at their fixes"
        part = part[1:]
    line += part
    keys += leg_keys
# The keys' points on the one line, in order; a fix shared by two legs keeps one key,
# with the later leg's pitch where the two differ (Boso).
framing_at, seen = [], {}
for pt, alt, ground, pitch in keys:
    where = (pt[0], pt[1])
    if where in seen:
        framing_at[seen[where]]["pitch_deg"] = pitch
        continue
    seen[where] = len(framing_at)
    framing_at.append({"point": index_of(line, pt) + 1, "height_m": alt - ground, "pitch_deg": pitch})

beats = [
    {"purpose": "On runway 01 at New Chitose, about to roll.",
     "subject": "rjcc", "framing": {"pitch_deg": 80},
     "motion": {"type": "eye", "at": [141.69237, 42.77393], "bearing_deg": 357, "alt_m": 45},
     "timing": {"duration_s": 4}},
    {"purpose": ("Take off from New Chitose, climb out over the Pacific, cruise down the "
                 "Tohoku coast at FL340, and descend from Nasu across Boso and Tokyo Bay "
                 "onto runway 34L at Haneda -- one flight, no stops."),
     "subject": "rjtt",
     "framing": {"height_m": framing_at[0]["height_m"], "pitch_deg": framing_at[0]["pitch_deg"]},
     "motion": {"type": "follow", "line": "route", "framing_at": framing_at, "smooth_m": 3000},
     "timing": {"pace": 4}},
]

plan = {
    "_note": ("New Chitose to Haneda: the real route (Y10/Y11) flown as the aeroplane, "
              "runway 01 out of RJCC to runway 34L at RJTT, as one follow on one line "
              "(documents/continuous-joins.md)."),
    "subjects": {
        "rjcc": {"name": "New Chitose Airport (RJCC)", "look_at": RJCC,
                 "footprint": [[141.67, 42.76], [141.71, 42.76], [141.71, 42.79], [141.67, 42.79]]},
        "rjtt": {"name": "Haneda Airport (RJTT)", "look_at": RJTT,
                 "footprint": [[139.74, 35.52], [139.80, 35.52], [139.80, 35.57], [139.74, 35.57]]},
    },
    "lines": {"route": {"name": "route", "path": line}},
    "beats": beats,
}
out = pathlib.Path(__file__).with_name("plan.json")
out.write_text(json.dumps(plan, indent=2, ensure_ascii=False) + "\n")
print("plan.json written;", len(beats), "beats;", len(line), "line points;", len(framing_at), "framing keys")
