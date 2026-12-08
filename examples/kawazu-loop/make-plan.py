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
viaduct crosses). Inside the loop the two turns stack, the lower deck
is in the upper one's shadow in the point cloud, and no sheet can be
read for most points there: that is the stacked core, modelled on the
winding angle as the next paragraphs describe.

Inside the stacked core (points 18 to 38) most of the sheet picks
cannot be trusted: within a few metres of a point there, the point
cloud holds both decks and the slope between them, and the picks
zigzag +-10 m from point to point -- a -49% plunge at point 18, then
grades of +13, -25, +12, -25, +13, +31 and -43% across points 27 to
39 -- where the real deck descends monotonically. They are the other
tier's deck, or the slope, read at the wrong point. So the core's
surface is modelled, not measured: the bridge's deck is a
constant-grade spiral, so its height is linear in the winding angle
between the two anchors the measurements do support -- point 17
(242 m at +91 degrees, the last sheet of the entry sequence that
descends smoothly point to point) and point 39 (207 m at -758
degrees). That is 0.041 m of fall per degree of winding, about 15 m
per turn. The core is the points between the anchors whose sheet
pick deviates from that line by more than 3 m; the picks at points
36 and 38 sit within about a metre of it and stay.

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

The framing height is 2 m throughout. For one version it was 4 m
through the loop (framing_at, points 15 to 53): the lift was added
while the surface the line carries was still wrong in the core and
the tail, and it bought the camera room against a deck the plan did
not yet have right. With the surface since made faithful to the
measurements -- the winding model in the core, the tail's sheets read
from the tileset -- the owner watched the tour (2026-12-09) and
reported the camera riding too high inside the loop. The lift had
been compensating for the old surface; over the corrected one the
framing follows the deck again, at the driver's 2 m the tour began
with.

The follow's smoothing is 30 m, not the wider width a line usually
wants: at 60 m the smoothed path cut the north approach's bend onto
the hillside inside it, and the check (against the terrain the demo
draws) put the camera up to 5 m under that slope; at 30 m it stays on
the road, and no frame of the check is under the ground.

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
         12: 253, 13: 250.5, 14: 248.5, 15: 246.5, 16: 244.5, 17: 242, 18: 224.5,
         19: 220, 20: 221.5, 21: 219, 22: 217.5, 23: 216.5, 24: 214.5, 25: 215,
         26: 214, 27: 207.5, 28: 212.5, 29: 209.5, 30: 202.5, 33: 203.5,
         34: 195.5, 35: 199.5, 36: 212, 37: 213.5, 38: 209.5,
         # The viaduct tail's sheets (see the docstring): the dominant flat
         # sheet within 2.5 m of the point, read 2026-12-09.
         39: 207, 40: 204, 41: 202.5, 42: 199, 43: 197, 44: 194, 45: 191.5,
         46: 189.5, 47: 186, 48: 183.5,
         49: 181.5, 50: 179, 51: 178, 52: 176.5, 53: 175.5, 54: 175, 55: 174,
         56: 172, 57: 170.5, 58: 167, 59: 167.5, 60: 164, 61: 161.5}

# The stacked core's surface is modelled on the winding angle (see the
# docstring): height linear in the angle around the loop's centre
# between the two anchors the sheet supports, points 17 and 39.
CENTRE = (138.9387, 34.7920)
wind = []
_prev = None
for p in pts:
    a = math.degrees(math.atan2((p[1] - CENTRE[1]) * 111000,
                                (p[0] - CENTRE[0]) * 111000 * math.cos(math.radians(CENTRE[1]))))
    if _prev is not None:
        while a - _prev > 180:
            a -= 360
        while a - _prev < -180:
            a += 360
    wind.append(a)
    _prev = a
TOP, BOT = 17, 39
_wind_top = (SHEET[TOP], wind[TOP])
_wind_bot = (SHEET[BOT], wind[BOT])

def wind_model(k):
    """The deck's height at point k from the winding model: linear in the
    winding angle between the anchors at points 17 and 39."""
    h0, w0 = _wind_top
    h1, w1 = _wind_bot
    return h0 + (h1 - h0) * (wind[k] - w0) / (w1 - w0)

# The core: the points between the anchors whose sheet pick deviates
# from the winding model by more than 3 m (the unmeasured points between
# them take the model too, for one continuous surface). From the data
# this is points 18..35 and 37; the picks at 36 and 38 sit within about
# a metre of the line and stay.
CORE = [k for k in range(TOP + 1, BOT)
        if k not in SHEET or abs(SHEET[k] - wind_model(k)) > 3]

def surface(k):
    """The surface at point k: the winding model inside the stacked core, else
    the measured sheet where it could be read, else the elevation-API model
    (plus 3 m inside the loop's span, the correction the first reading of
    this plan applied there; no point currently falls back to it, the core
    and the tail's sheets having replaced it). On the
    approaches the road is on the ground, so the surface is the higher of the sheet
    and the terrain there: the two readings of the same hillside differ by metres,
    and the camera must clear both (the eye version's altitudes did the same)."""
    if k in CORE:
        return wind_model(k)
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
     "motion": {"type": "follow", "line": "descent", "smooth_m": 30},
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
