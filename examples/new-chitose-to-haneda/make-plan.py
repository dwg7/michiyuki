#!/usr/bin/env python3
"""Build plan.json for the New Chitose to Haneda flight tour.

The camera is the aeroplane. It stands on runway 01L at New Chitose
(an eye at the start of the take-off roll), then follows the whole
route as ONE follow: the take-off roll on 01L, the climb out and the
big right turn, up to FL340 down the Pacific side of Tohoku, and the
descent from Nasu along the Boso coast and across Tokyo Bay onto
runway 34R at Haneda, touching down and rolling out on the runway.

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
NZE. The real flight takes about 95 minutes; the tour takes about 17.

The airport ends are built on the runways themselves (rebuilt
2026-12-10). Runway data is AIP Japan AD 2.12 (lengths, true
bearings, airport elevations), cross-checked against OurAirports
threshold coordinates and OpenStreetMap runway geometry:

- RJCC 01L: threshold 42.761600, 141.692993, true bearing 352.62
  degrees, 3,000 m, no displaced threshold; airport elevation 21 m.
- RJTT 34R: physical end 35.539694, 139.805136, true bearing 329.88
  degrees, 3,360 m; the landing threshold is displaced 360 m, so
  landings use the inner 3,000 m; airport elevation 6 m.

Which runways, and the shape of the departure and arrival, are from
actual operations: FlightAware track records (ADS-B derived) for
JAL504 and ANA54 over 2026-12-05 to 2026-12-10 (12 flights). Every
flight left New Chitose on the 01 runways (01L eleven times, 01R
once), climbed straight, and turned right over the north side of the
airport from about 2,000 ft, through east to south, toward TOBBY --
the shape the line already had. On north-wind days nine of ten
flights landed at Haneda on 34R (one on 34L; the one south-wind day
both used runway 23): down the west coast of Boso, a right turn west
across the south of Tokyo Bay at about 3,700 ft, then a right turn
onto the 34R final. The tour used to land on 34L; it now lands on
34R, the runway this route actually uses. The 34R final passes about
1.3 km west of Umihotaru, so the Aqua-Line still goes by, on the
right, on the way in.

The airport profiles are a wide-body's (A350-900 and 767-300ER fly
this route; figures from the Airbus and Boeing airport planning
documents and the EUROCONTROL performance database, read 2026-12-10):

- Take-off: roll about 1,300 m to rotation at about 75 m/s (the
  pace-scaled speed the acceleration limit gives over that roll),
  lift off, climb away at about 13 per cent at first, easing to
  about 8 per cent through the turn.
- Arrival: intercept the 3-degree glide about 10 km from the landing
  threshold, cross it on the 50 ft (15 m) glide, flare, touch down
  about 400 m past it (the aiming point is about 300 m past it), and
  roll out about 1,000 m to a stop, still on the runway.

The airport keys' heights are set so the COMPILED profile meets those
numbers, not the raw keys: a follow smooths its framing heights over
plus and minus smooth_m, so a key's height is a moving average's
input, and the roll and the flare -- a kilometre and a half of flat
inside a climb or a glide -- would be smoothed away if the keys
simply said them. The plan's smooth_m is 2,000 m, not the 3,000 m the
flight used to fly with, for the same reason: at 3,000 m the roll and
the flare would not survive the smoothing at all. The airway's
corners are gentle enough that the speed planner still sees the
airway at 2,000 m (measured: the cruise speeds stay in the band the
3,000 m plan flew, and the tour takes about a minute longer). The keys near the two runways were adjusted
against the compiled track until the measured profile sat on the
runway for the roll, rotated where the key says, crossed the
threshold at 50 ft and touched down in the zone (measured 2026-12-10;
the method is the compiler's own: compile, read the track's drops
back, correct the keys, again).

One plan knob had to move for the rolls: max_ground_flow. The
ground-flow speed limit (speed over height) is a near-ground camera
rule; on a runway the aeroplane is at full speed at no height, so at
the default 0.5 the roll would be capped at walking pace. The plan
sets max_ground_flow 12 in its defaults, and the runway speeds then
come from the acceleration limit (2.5 x pace^2), which is the
aeroplane's own number. Up high the limit never binds, so the cruise
is unchanged.

Key placement: the compiler reads a follow's framing keys in two
different arc lengths. A key's place is the sum of the line's legs,
each measured in its own local frame (director-plan.ts distanceTo),
but the follow samples the line in the frame of its first point
(followPath's local), and on a 930 km line running 7 degrees of
latitude south the two disagree by up to about 7 km at the far end --
enough to put the old plan's last key (15 m at Haneda) some 7 km past
the runway, so the camera ended its descent still 130 m up. The keys
below are therefore assigned to the line point whose leg-sum arc
length equals the target place's first-point-frame arc length, which
is the measure the follow itself uses: every key then takes effect at
the place it names. (The compiler could be changed to use one measure;
that would move every existing tour's keys, so the plan carries the
correction instead, and says so.)

What the one follow gives up is the per-segment knobs: one pace (4),
one smooth_m (2,000 m), no speed_mps cap. Two knobs made the segmented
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

def point_at(origin, bearing_deg, dist_m):
    """The point dist_m metres from origin on a true bearing (the same
    equirectangular reckoning densify uses; good to metres over the
    length of a runway and its final)."""
    lat = origin[1] + (dist_m * math.cos(math.radians(bearing_deg))) / 111000.0
    lng = origin[0] + (dist_m * math.sin(math.radians(bearing_deg))) / (111000.0 * math.cos(math.radians(origin[1])))
    return [round(lng, 6), round(lat, 6)]

# Runways (AIP Japan AD 2.12, read 2026-12-10; see the docstring).
RJCC_01L = [141.692993, 42.761600]          # threshold, south end
RJCC_HDG = 352.62                            # true bearing of 01L/01R
RJTT_34R_END = [139.805136, 35.539694]       # physical south-east end
RJTT_HDG = 329.88                            # true bearing of 34R
RJTT_34R = point_at(RJTT_34R_END, RJTT_HDG, 360)   # landing threshold (displaced 360 m)

def rjcc(dist_m):
    return point_at(RJCC_01L, RJCC_HDG, dist_m)

def rjtt(dist_m):
    """A point dist_m metres from the 34R landing threshold along the
    centre line: negative before it (on the final), positive past it
    (on the runway)."""
    return point_at(RJTT_34R, RJTT_HDG, dist_m)

RJCC = [141.6923, 42.7752]
TURN = [141.8000, 42.8000]
TOBBY = [141.7600, 41.9187]
LARCH = [141.7985, 41.5032]
MWE = [141.1574, 40.8089]
PEONY = [140.8729, 39.8327]
KAEDE = [140.4561, 38.3457]
NZE = [140.0358, 36.7827]
BOSO = [140.4200, 35.6000]
RJTT = [139.7697, 35.5355]

# The departure: the roll on 01L from 50 m past the threshold, rotation
# at 1,300 m, lift-off at 1,550 m, straight to 6,000 m, then the right
# turn the real flights make, through north-east and east to the turn
# point. Heights are camera altitudes: the roll at the eye's 8 m over
# the runway, then a climb of about 13 per cent easing to about 8.
# (The alts of the keys up to the turn point are the calibrated ones --
# see the docstring: they are what makes the compiled, smoothed
# profile fly the numbers above.)
DEP_KEYS = [
    (rjcc(50), 27, 19, 80), (rjcc(1300), 27, 19, 78), (rjcc(1550), 22, 20, 75),
    (rjcc(2000), 24, 22, 74), (rjcc(2500), 52, 23, 73), (rjcc(3000), 150, 25, 68),
    (rjcc(4500), 330, 30, 70), (rjcc(6000), 330, 40, 74),
    ([141.7200, 42.8500], 870, 70, 74), ([141.7700, 42.8550], 1300, 85, 74),
    (TURN, 1800, 92, 74),
]

# The arrival after Boso: down the west coast of the peninsula, west
# across the south of the bay at about 3,700 ft (1,130 m), the right
# turn onto the 34R final, and the glide. Heights are camera altitudes
# over the sea (ground 0) until the airport (ground 6).
ARR_KEYS = [
    (BOSO, 2600, 5, 72),
    ([140.2500, 35.4500], 1900, 5, 65), ([140.1300, 35.3300], 1400, 5, 62),
    ([140.1000, 35.2800], 1130, 0, 60), ([139.9600, 35.2830], 1010, 0, 58),
    ([139.9000, 35.3150], 880, 0, 58), ([139.8780, 35.3750], 700, 0, 58),
]
# The glide: camera altitude 28.5 m at the landing threshold (the
# threshold is 5.5 m up; the glide crosses it 15 m over it; the eye is
# 8 m over that), rising at tan(3 degrees) before it; the flare to the
# eye's 8 m over the runway at the touchdown, 400 m past the threshold;
# then the roll-out at that height to a stop 1,900 m past it. (Alts
# calibrated against the compiled profile, like the departure's.)
GLIDE_KEYS = [(rjtt(-10000), 614, 0, 58), (rjtt(-7000), 436, 0, 58),
              (rjtt(-5000), 322, 0, 58), (rjtt(-3000), 211, 0, 58)]
GLIDE_KEYS += [
    (rjtt(-1500), 113, 2, 57), (rjtt(-500), 34, 4, 58),
    (rjtt(0), 9, 6, 60), (rjtt(400), 8, 6, 68),
    (rjtt(900), 11, 6, 74), (rjtt(1400), 11, 6, 76),
]

# The legs of the route, as they were when they were segments: waypoints, the densifying
# step, and the framing keys (waypoint, target altitude, ground there, pitch). The legs
# now only contribute their points and their keys to the one line and the one follow.
LEGS = [
    ([rjcc(50), rjcc(500), rjcc(1000), rjcc(1300), rjcc(1550), rjcc(2000), rjcc(2500),
      rjcc(3000), rjcc(4500), rjcc(6000)], 0.3,
     DEP_KEYS[:8]),
    ([rjcc(6000), [141.7200, 42.8500], [141.7700, 42.8550], TURN], 2.0,
     DEP_KEYS[8:]),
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
    ([BOSO, [140.2500, 35.4500], [140.1300, 35.3300], [140.1000, 35.2800],
      [139.9600, 35.2830], [139.9000, 35.3150], [139.8780, 35.3750], rjtt(-10000)], 2.0,
     ARR_KEYS),
    ([rjtt(-10000), rjtt(-7000), rjtt(-5000), rjtt(-3000), rjtt(-1500), rjtt(-500),
      rjtt(0), rjtt(400), rjtt(900), rjtt(1400)], 0.4,
     GLIDE_KEYS),
]

line, keys = [], []
for wps, step, leg_keys in LEGS:
    part = densify(wps, step)
    if line:
        assert part[0] == line[-1], "the legs must meet at their fixes"
        part = part[1:]
    line += part
    keys += leg_keys
# The keys, deduplicated as before (a fix shared by two legs keeps one key,
# with the later leg's pitch where the two differ).
dedup, seen = [], {}
for pt, alt, ground, pitch in keys:
    where = (pt[0], pt[1])
    if where in seen:
        dedup[seen[where]] = (dedup[seen[where]][0], dedup[seen[where]][1],
                              dedup[seen[where]][2], pitch)
        continue
    seen[where] = len(dedup)
    dedup.append((pt, alt, ground, pitch))

# Key placement, in the compiler's own two arc lengths (see the docstring):
# dist_along is director-plan.ts's distanceTo summed over the line (each leg
# in its own local frame); local_arc is the same line measured in the first
# point's frame, which is the frame followPath samples in. A key for a place
# goes to the line point whose dist_along equals the place's local_arc.
R_E = 6378137.0
DEG = math.pi / 180.0
def leg_m(a, b):
    return math.hypot((b[0] - a[0]) * DEG * R_E * math.cos(a[1] * DEG),
                      (b[1] - a[1]) * DEG * R_E)
dist_along = [0.0]
for a, b in zip(line, line[1:]):
    dist_along.append(dist_along[-1] + leg_m(a, b))
o = line[0]
xy = [((p[0] - o[0]) * DEG * R_E * math.cos(o[1] * DEG), (p[1] - o[1]) * DEG * R_E)
      for p in line]
local_arc = [0.0]
for a, b in zip(xy, xy[1:]):
    local_arc.append(local_arc[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))

def index_of(pt):
    return min(range(len(line)), key=lambda i: abs(line[i][0] - pt[0]) + abs(line[i][1] - pt[1]))

framing_at, used = [], set()
for pt, alt, ground, pitch in dedup:
    target = local_arc[index_of(pt)]
    j = min(range(len(line)), key=lambda i: abs(dist_along[i] - target))
    assert j not in used, f"two framing keys land on line point {j + 1}"
    used.add(j)
    framing_at.append({"point": j + 1, "height_m": alt - ground, "pitch_deg": pitch})
framing_at.sort(key=lambda k: k["point"])

beats = [
    {"purpose": "On runway 01L at New Chitose, about to roll.",
     "subject": "rjcc", "framing": {"pitch_deg": 80},
     "motion": {"type": "eye", "at": rjcc(50), "bearing_deg": 352.6, "alt_m": 27},
     "timing": {"duration_s": 4}},
    {"purpose": ("Take off from runway 01L at New Chitose, climb out over the Pacific, cruise down the "
                 "Tohoku coast at FL340, and descend from Nasu along the Boso coast and across "
                 "Tokyo Bay onto runway 34R at Haneda -- one flight, no stops."),
     "subject": "rjtt",
     "framing": {"height_m": framing_at[0]["height_m"], "pitch_deg": framing_at[0]["pitch_deg"]},
     "motion": {"type": "follow", "line": "route", "framing_at": framing_at, "smooth_m": 2000},
     "timing": {"pace": 4}},
]

plan = {
    "_note": ("New Chitose to Haneda: the real route (Y10/Y11) flown as the aeroplane, "
              "runway 01L out of RJCC to runway 34R at RJTT, as one follow on one line "
              "(documents/continuous-joins.md). The runway ends are built on AIP Japan "
              "runway data and on FlightAware track records for 2026-12-05 to 2026-12-10; "
              "see make-plan.py."),
    "defaults": {"max_ground_flow": 12},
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
print("arc-length disagreement at the far end (m):", round(dist_along[-1] - local_arc[-1]))
