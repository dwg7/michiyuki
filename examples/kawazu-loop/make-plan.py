#!/usr/bin/env python3
"""Build plan.json for the Kawazu loop bridge tour: a driver's run down the road.

The descent is one follow over a line that carries the deck's heights:
the camera rides about 2 m over the deck and looks along the road
(pitch 84, nearly level), and its speed is planned along the whole run.
On this road that is the view that reads: the vegetation comes in at
about 4 m over the surface, so from higher up you are looking at the
tops of trees, not down the road. (Direction from the owner, 2026-12-09,
after watching the first version, which flew the descent at 110 m over
the ground.)

The tour's second version ran the descent as a chain of 64 eye beats
stating each camera outright, because a follow's height was over the
ground envelope under its line, and this road is a viaduct wound round
a hillside, so the envelope was the slope, not the road. The chain flew,
but in pulses, one easing per eye (about every six seconds). A line can
now carry its own heights, and a follow over such a line runs on the
line's surface, so the chain is gone: the deck's profile is the line.

The profile the line carries, point by point: where the deck was
measured (SHEET below), the measurement; elsewhere the modelled deck.
The model, because the elevation model is bare earth: the Geospatial
Information Authority of Japan API values along the line (read
2026-12-09) descend smoothly on the two approaches, where the road is
on the ground (277.5 m to 223 m, then 174 m to 159 m), and oscillate
by +-15 m through the loop, where they read the slope the viaduct
crosses. The loop's deck is taken as a steady -4.5% grade between
those two anchors (223 m at 480 m along the line, 174 m at 1,560 m),
which is what the road does: 45 m of fall over the bridge. The
measurements were read from the ground the viewer actually draws: the
surfels of the dorayaki-kawazu tileset (measured 2026-12-09, the sheet
of splat heights within a few metres of each point). Where the sheet
is unambiguous it replaces the model; it showed the modelled profile
running up to 18 m under the real deck at the loop's entry (points 14
to 17, where the model followed the elevation API down the slope the
viaduct crosses). Inside the loop the two turns stack; that part of
the deck was first modelled on the winding angle, and is now
measured, as the next paragraph describes.

The stacked core (points 18 to 38) was re-measured on 2026-12-09.
The tileset is MMS, not airborne: it holds the lower deck as well as
the upper, so the core's deck can be read after all. The earlier
picks there zigzagged +-10 m from point to point -- a -49% plunge at
point 18, then grades of +13, -25, +12, -25, +13, +31 and -43%
across points 27 to 39 -- but that was a failure of the reading (a
dominant-bin pick taking the other tier's deck, or the slope between
them), not missing data: the real deck descends monotonically. The
re-measurement reads, for each point, the flat band of splat heights
within a few metres of it, and selects the band two independent
ways -- a ribbon walk from the anchors the readings support (point
17 at 241.2 m, point 39 at 207 m, point 48 at 183.9 m) and a global
pass over all the bands minimising grade roughness -- which agree
within 0.75 m at every point; the tail's readings (points 39 to 48)
reproduce the sheets this plan already carried within 0.4 m, which
validates the method. Those readings are in SHEET below for points
14 to 38 and replace the winding model (height linear in the winding
angle between points 17 and 39) that this plan carried before:
against the measurements that model's surface ran 3.3 to 7.0 m over
the real deck through the entry and the first turn (points 18 to 28,
worst at point 22), 1.3 to 2.0 m over at points 29 to 32, matched
within 0.7 m at points 33 to 36, and sat 1.3 m under at point 37.
The measured profile descends monotonically, steeply at the entry
(about -9 to -10% over points 17 to 20) and easing through the
middle (about -1 to -5%), where the winding model spread the
anchors' 35 m of fall evenly over the angle. The one reading that
rises, point 29 (221.0 m against point 28's 220.4 m), has the two
points' bands overlapping within their ~1 m spread; the surface
takes it flat at 220.4 m rather than carry a climb the road does
not make.

The exit anchor needs care, because the first reading of this plan
got it wrong: point 39's height was taken as the elevation-API model
plus 3 m (195.5 m), but the API there reads the bare earth of the
gully under the viaduct's tail, not the deck. The tileset at point
39 holds one flat sheet at 207 m (the median splat within 2.5 m),
and the tail's sheets read the same way -- the dominant flat sheet
within 2.5 m of each point -- descend smoothly from 207 m at point
39 to 186 m at point 47, meeting the exit sequence at point 48
(183.5 m). Those readings are in SHEET below, marked as the tail's.
With the anchor at 195.5 m the winding line ran 10 m under the
terrain the check reads at points 36 to 38 and the compile failed;
at 207 m it passes within about a metre of the lowest sheet the
tileset holds at those points.

The tail beyond point 48 at first carried values the band method
had not read -- among them a +0.5 m bump across points 58 to 59
(167.0 to 167.5 m) that the deck does not make. The lateral
diagnosis (2026-12-09) read the tail's band the way the core was
read -- the flat band of splat heights at each point, chosen by a
global pass anchored at point 48's measured 183.9 m, which
reproduces points 44 to 48 within 0.4 m -- and found the carried
surface running up to 2.6 m over the deck (worst at point 55),
the camera with it: +4.4 m over the real deck near the run's end,
in the last fifty seconds. Those readings are in SHEET below for
points 49 to 61; the profile descends monotonically, and the
camera now holds its 2 m over the measured deck to the end of
the tail. Point 62 holds no splats within 6 m -- the tiles'
edge -- and keeps the value it had; the camera rests 19 m short
of it in any case.

The framing height is 2 m throughout. For one version it was 4 m
through the loop (framing_at, points 15 to 53): the lift was added
while the surface the line carries was still wrong in the core and
the tail, and it bought the camera room against a deck the plan did
not yet have right. With the surface since made faithful to the
measurements -- the core and the tail's sheets read from the
tileset -- the owner watched the tour (2026-12-09) and
reported the camera riding too high inside the loop. The lift had
been compensating for the old surface; over the corrected one the
framing follows the deck again, at the driver's 2 m the tour began
with.

The follow's smoothing is 15 m. It was 30 m -- itself chosen over
the wider width a line usually wants, because at 60 m the smoothed
path cut the north approach's bend onto the hillside inside it, and
the check (against the terrain the demo draws) put the camera up to
5 m under that slope. But the smoothing is a box mean applied twice
over the ~5 m samples, and at 30 m its kernel (half three samples,
an effective +-30 m triangle) pulled the path inside the loop's
turns: the turns' local radius is 25 to 30 m, not the structure's
nominal 40, and the measured cut peaked at 3.7 m, leaving 0.03 m
to the nearest of the parapet's surfels (the lateral diagnosis,
2026-12-09). At 15 m the half is two samples (+-10 m; the half is
quantised by the sampling, so the exact value is not delicate),
the steady pull on a 27 m radius falls from 3.7 m to about 1.9 m,
and the measured cut peaks at 2.5 m. Against the parapet's surfels
the margin's median rises from 2.6 m to 3.1 m, and the samples
passing within half a metre of one fall from eight to two. The one
cost the check reports is a turning warning: the bearing rate
peaks at 15.1 degrees per second, just over the 15 limit, in the
run's last two seconds, where the gaze rounds the line's final
hook -- the last point turns about 72 degrees, and the camera,
which stops 19 m short of it, never flies it. In the loop the
rate peaks at 11.8.

The line is OpenStreetMap's: the ways of route relation 8824623
(Route 414) chained in relation order and read backwards, so the tour
runs downhill, Amagi side to Kawazu side. The road graph alone cannot
be chained through the loop (the two turns share junctions; shortest
and straightest chains both leave the spiral), which the first version
of this tour measured: the relation chain winds 860 degrees around the
loop's centre, the graph chains about 220.
"""
import json, math, pathlib

HERE = pathlib.Path(__file__).parent
path = json.loads((HERE / "path.json").read_text())

def dist(a, b):
    return math.hypot((b[0] - a[0]) * 111000 * math.cos(math.radians(a[1])), (b[1] - a[1]) * 111000)

cum = [0.0]
for a, b in zip(path, path[1:]):
    cum.append(cum[-1] + dist(a, b))

# Sample the line every ~30 m (the loop's radius is 40 m; at 30 m the
# chord stays within ~3 m of the road).
idx, j = [], 0
for t in list(range(0, int(cum[-1]), 30)) + [int(cum[-1])]:
    while j < len(cum) - 1 and cum[j] < t:
        j += 1
    if not idx or idx[-1] != j:
        idx.append(j)
pts = [path[i] for i in idx]
along = [cum[i] for i in idx]

# GSI elevation API along the line, read 2026-12-09 (see docstring).
API = [277.5, 275.2, 273.5, 271.6, 268.9, 266.9, 264.9, 262.6, 261, 258.5, 256.5, 254.9, 252.6, 250, 241.5, 234.7, 223, 223.1, 221.5, 217.4, 210.4, 203.8, 183.1, 184.7, 188.5, 191.7, 193.2, 207.5, 210.6, 208.8, 189.2, 183.6, 187.3, 188.2, 189.9, 195.1, 211.6, 210.6, 208.7, 195, 187, 185.2, 179.4, 177.8, 175.3, 174.8, 171.6, 168.1, 161, 169.9, 178.7, 177, 175.4, 173.9, 172.4, 171.2, 169.4, 167.9, 165.6, 164.7, 163.1, 160.7, 159.1]
A, B = 16, 52  # the anchors: last approach sample, first exit sample
deck = []
for k in range(len(pts)):
    if k <= A:
        deck.append(API[k])
    elif k >= B:
        deck.append(API[k])
    else:
        u = (along[k] - along[A]) / (along[B] - along[A])
        deck.append(API[A] + (API[B] - API[A]) * u)

# The deck as the tileset's surfels give it (see docstring): point
# index -> the sheet's height in metres. Read 2026-12-09.
SHEET = {5: 267, 6: 265.5, 7: 265.5, 8: 262.5, 9: 259, 10: 258.5, 11: 255.5,
         12: 253, 13: 250.5,
         # Points 14 to 38: the 2026-12-09 re-measurement (see the
         # docstring): the flat band of splat heights at each point,
         # selected two independent ways that agree within 0.75 m.
         # Point 29 read 221.0, over point 28's band; taken flat at
         # 220.4 (see the docstring).
         14: 247.7, 15: 245.7, 16: 243.7, 17: 241.2, 18: 238, 19: 235.7,
         20: 232.7, 21: 230.7, 22: 228.8, 23: 228.4, 24: 226.9, 25: 225.4,
         26: 224.4, 27: 223.1, 28: 220.4, 29: 220.4, 30: 219.5, 31: 218.2,
         32: 217.3, 33: 217, 34: 214.9, 35: 213.6, 36: 211.9, 37: 210.8,
         38: 208.9,
         # The viaduct tail's sheets (see the docstring): the dominant flat
         # sheet within 2.5 m of the point, read 2026-12-09.
         39: 207, 40: 204, 41: 202.5, 42: 199, 43: 197, 44: 194, 45: 191.5,
         46: 189.5, 47: 186, 48: 183.5,
         # Points 49 to 61: the tail extension, read 2026-12-09 by the
         # lateral diagnosis with the re-measurement's band method (the
         # flat band of splat heights at each point, chosen by a global
         # pass over the bands anchored at point 48's measured 183.9 m;
         # the pass reproduces points 44 to 48 within 0.4 m). The values
         # these points carried before had not been read this way and
         # ran up to 2.6 m over the deck (see the docstring). Point 62
         # holds no splats within 6 m -- the data's edge -- and keeps
         # the value it had.
         49: 181.2, 50: 179, 51: 177.3, 52: 175.7, 53: 174.4, 54: 172.9,
         55: 171.4, 56: 169.7, 57: 168.4, 58: 166.1, 59: 165.1, 60: 163.4,
         61: 161.4}

def surface(k):
    """The surface at point k: the measured sheet where it could be read,
    else the elevation-API model (plus 3 m inside the loop's span, the
    correction the first reading of this plan applied there; no point
    currently falls back to it, the sheets having replaced it). On the
    approaches the road is on the ground, so the surface is the higher of
    the sheet and the terrain there: the two readings of the same hillside
    differ by metres, and the camera must clear both (the eye version's
    altitudes did the same)."""
    if k in SHEET:
        s = SHEET[k]
    else:
        s = deck[k] + (3 if A < k < B else 0)
    if k <= A or k >= B:
        s = max(s, API[k])
    return s

def alt_at(k):
    """The eye beats' altitudes: the higher of the deck and the terrain, plus 2 m
    (and never under the measured sheet + 1.2 m, as the eye version was corrected)."""
    alt = max(deck[k], API[k]) + 2 + (1.5 if 13 <= k <= 17 else 0)
    if k in SHEET:
        alt = max(alt, SHEET[k] + 1.2)
    return round(alt, 1)

def bearing(a, b):
    d_lng = (b[0] - a[0]) * math.cos(math.radians(a[1]))
    return (math.degrees(math.atan2(d_lng, b[1] - a[1])) + 360) % 360

line = [[round(p[0], 7), round(p[1], 7), round(surface(k), 1)] for k, p in enumerate(pts)]

beats = [
    {"purpose": "The whole spiral from the north-west, across the river.",
     "subject": "loop-bridge", "framing": {"height_m": 200, "pitch_deg": 65},
     "motion": {"type": "eye", "at": [138.9330, 34.7960], "bearing_deg": 130},
     "timing": {"duration_s": 6}},
    {"purpose": "Down to the road's start, and onto the road.",
     "subject": "loop-bridge", "framing": {"pitch_deg": 84},
     "motion": {"type": "eye", "at": pts[0], "bearing_deg": round(bearing(pts[0], pts[1]), 1),
                "alt_m": alt_at(0), "speed_mps": 60},
     "timing": {"pace": 2}},
    {"purpose": "Down the road, twice round the spiral, and out at the bottom.",
     "subject": "loop-bridge", "framing": {"height_m": 2, "pitch_deg": 84},
     "motion": {"type": "follow", "line": "descent", "smooth_m": 15},
     "timing": {"pace": 1.9, "join_s": 3}},
]

plan = {
    "_note": ("Kawazu loop bridge: Route 414's double loop (the Nanadaru viaduct) in Kawazu, "
              "Shizuoka, driven at road level: one follow at 2 m over a deck whose measured "
              "heights the line itself carries (see make-plan.py). The line is OpenStreetMap's, "
              "chained in route-relation order."),
    "subjects": {
        "loop-bridge": {
            "name": "Kawazu-Nanadaru loop bridge (Nanadaru viaduct), Route 414",
            "footprint": [[138.93787960340745, 34.79132151257463], [138.93952039659257, 34.79132151257463],
                          [138.93952039659257, 34.79267848742537], [138.93787960340745, 34.79267848742537]],
            "look_at": [138.9387, 34.7920],
            "structure": {"radius_m": 70, "top_m": 240},
        },
    },
    "lines": {
        "descent": {"name": "descent", "path": line},
    },
    "beats": beats,
}
(HERE / "plan.json").write_text(json.dumps(plan, indent=2, ensure_ascii=False) + "\n")
print("plan.json written:", len(beats), "beats; line", len(line), "points; deck", line[0][2], "->", line[-1][2])
