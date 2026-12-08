#!/usr/bin/env python3
"""Build plan.json for the New Chitose to Haneda flight tour.

The camera is the aeroplane. It stands on runway 01 at New Chitose (an
eye at 45 m above sea level), then follows the route in segments: the
departure (climb out, the big right turn, up to 3,000 m), the climb and
cruise down the Pacific side of Tohoku at FL340, and the descent from
Nasu across the Boso peninsula and Tokyo Bay onto runway 34L at Haneda.

Why segments: a follow samples its line every 5 m, and the compiler
takes Math.max over the samples' speeds, which overflows the call stack
somewhere under an 850 km line. Segments of at most ~180 km compile
fine, and the joints sit at fixes where the height and pitch keys agree,
so the flight is continuous. (Measured 2026-12-09; the one-line cruise
died with "Maximum call stack size exceeded" in compilePlan.)

A follow's framing height is over the ground under the camera, so each
key below is the target altitude minus the ground at that fix
(Geospatial Information Authority of Japan elevation API, read
2026-12-09; sea fixes are 0): turn point 92, MWE 116, PEONY 734,
KAEDE 428, NZE 218, Boso coast 5, Kisarazu 3, Haneda 4.

The route is the real one (airways Y10/Y11; flightplandatabase plans
for RJCC-RJTT and passenger accounts): TOBBY, LARCH, MWE, PEONY, KAEDE,
NZE. The real flight takes about 95 minutes; the tour takes 24.

Two knobs make the flight fit. `pace` (3 on the departure and the
arrival, 4 in between) scales a follow's limits -- acceleration with
pace squared, the vertical-bend speed limit with pace -- because the
subject is an airliner, not a car. `smooth_m` (3,000 m on the long
legs) rounds the line's corners over kilometres: the airway is smooth,
and the curvature the speed planner sees should not be the densified
line's vertex kinks. Measured 2026-12-09: 1,449.7 s in 10 shots, no
turning warnings; the same plan at pace 1 took 8,427.8 s.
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

# name, waypoints, step_km, speed_mps, keys: (waypoint, target_alt, ground, pitch)
SEGMENTS = [
    ("departure", [RJCC, [141.6900, 42.8150], [141.6860, 42.8600], [141.7450, 42.8750], TURN], 3.0, 260,
     [(RJCC, 45, 20, 80), (TURN, 1800, 92, 74)]),
    ("climb", [TURN, [141.7900, 42.3500], TOBBY], 8.0, 2400,
     [(TURN, 1800, 92, 74), (TOBBY, 8000, 0, 75)]),
    ("tohoku-1", [TOBBY, LARCH], 8.0, 3200,
     [(TOBBY, 8000, 0, 75), (LARCH, 10363, 0, 75)]),
    ("tohoku-2", [LARCH, [141.4500, 41.1500], MWE], 8.0, 3200,
     [(LARCH, 10363, 0, 75), (MWE, 10363, 116, 72)]),
    ("tohoku-3", [MWE, PEONY], 8.0, 3200,
     [(MWE, 10363, 116, 72), (PEONY, 10363, 734, 72)]),
    ("tohoku-4", [PEONY, KAEDE], 8.0, 3200,
     [(PEONY, 10363, 734, 72), (KAEDE, 10363, 428, 72)]),
    ("descent-1", [KAEDE, [140.2500, 37.5500], NZE], 8.0, 2600,
     [(KAEDE, 10363, 428, 72), (NZE, 5500, 218, 65)]),
    ("descent-2", [NZE, [140.2000, 36.0000], BOSO], 8.0, 1600,
     [(NZE, 5500, 218, 65), (BOSO, 2600, 5, 62)]),
    ("arrival", [BOSO, [140.1500, 35.4700], KISARAZU, UMIHOTARU, [139.8300, 35.4650], FINAL, [139.7850, 35.5050], RJTT], 3.0, 700,
     [(BOSO, 2600, 5, 72), (KISARAZU, 900, 3, 62), (UMIHOTARU, 350, 0, 58), (FINAL, 130, 0, 55), (RJTT, 19, 4, 50)]),
]

lines, beats = {}, [
    {"purpose": "On runway 01 at New Chitose, about to roll.",
     "subject": "rjcc", "framing": {"pitch_deg": 80},
     "motion": {"type": "eye", "at": [141.69237, 42.77393], "bearing_deg": 357, "alt_m": 45},
     "timing": {"duration_s": 4}},
]
PACES = {"departure": 3, "climb": 4, "tohoku-1": 4, "tohoku-2": 4, "tohoku-3": 4,
         "tohoku-4": 4, "descent-1": 4, "descent-2": 4, "arrival": 3}
SMOOTH_M = {"departure": 1000, "climb": 3000, "tohoku-1": 3000, "tohoku-2": 3000,
            "tohoku-3": 3000, "tohoku-4": 3000, "descent-1": 3000, "descent-2": 3000}
PURPOSES = {
    "departure": "Take off, climb north, and make the big right turn to the south, up to 1,800 m.",
    "climb": "Climb away from Hokkaido, out over the Pacific, up to 8,000 m at TOBBY.",
    "tohoku-1": "Up to FL340 by LARCH.",
    "tohoku-2": "Cruise down the Pacific side: to MWE, off Sanriku.",
    "tohoku-3": "Cruise on to PEONY.",
    "tohoku-4": "Cruise on to KAEDE, the last fix at FL340.",
    "descent-1": "Descend from KAEDE to Nasu (NZE), 5,500 m.",
    "descent-2": "Descend on to the Boso coast, 2,600 m.",
    "arrival": "Across the Boso peninsula, over Tokyo Bay past Umihotaru, and onto runway 34L at Haneda.",
}
for name, wps, step, speed, keys in SEGMENTS:
    line = densify(wps, step)
    lines[name] = {"name": name, "path": line}
    framing_at = [{"point": index_of(line, pt) + 1, "height_m": alt - ground, "pitch_deg": pitch}
                  for pt, alt, ground, pitch in keys]
    beats.append({
        "purpose": PURPOSES[name],
        "subject": "rjcc" if name in ("departure", "climb") else "rjtt",
        "framing": {"height_m": framing_at[0]["height_m"], "pitch_deg": framing_at[0]["pitch_deg"]},
        "motion": {"type": "follow", "line": name, "speed_mps": speed, "framing_at": framing_at,
                    **({"smooth_m": SMOOTH_M[name]} if name in SMOOTH_M else {})},
        "timing": {"pace": PACES[name]},
    })

plan = {
    "_note": ("New Chitose to Haneda: the real route (Y10/Y11) flown as the aeroplane, "
              "runway 01 out of RJCC to runway 34L at RJTT. The cruise is in segments "
              "because one 850 km follow overflows the compiler (see make-plan.py)."),
    "subjects": {
        "rjcc": {"name": "New Chitose Airport (RJCC)", "look_at": RJCC,
                 "footprint": [[141.67, 42.76], [141.71, 42.76], [141.71, 42.79], [141.67, 42.79]]},
        "rjtt": {"name": "Haneda Airport (RJTT)", "look_at": RJTT,
                 "footprint": [[139.74, 35.52], [139.80, 35.52], [139.80, 35.57], [139.74, 35.57]]},
    },
    "lines": lines,
    "beats": beats,
}
out = pathlib.Path(__file__).with_name("plan.json")
out.write_text(json.dumps(plan, indent=2, ensure_ascii=False) + "\n")
print("plan.json written;", len(beats), "beats")
