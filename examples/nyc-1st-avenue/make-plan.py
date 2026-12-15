#!/usr/bin/env python3
"""Plan for a drive north up 1st Avenue, Midtown East, New York, at a driver's height.

path.json is the avenue's surface road as chained from OpenStreetMap (the northbound ways named 1st Avenue, no tunnel ways,
shortest chain from the southmost to the northmost node). The line carries the road's heights, read from the DTM of the
dorayaki-nyc-midtown tileset (zoom 14, bilinear): along the road the DTM equals the road splats' lowest heights within 0.1 m
(measured on 287 samples), so the camera rides on the road as the viewer draws it. The tunnel under the United Nations
(OSM layer -1, E 42nd to E 48th) is not driven: the lidar holds its roof, not its interior, and the DTM holds no tunnel, so a
camera in it would be 5 to 7 m under the terrain. The surface road runs over it.
"""
import json, math, pathlib, sys
from PIL import Image

here = pathlib.Path(__file__).parent
DTM = sys.argv[1]   # a directory of the DTM's Terrarium PNG tiles, <z>/<x>/<y>.png (zoom 14)

_tiles = {}
def _tile(z, x, y):
    if (z, x, y) not in _tiles:
        try:
            im = Image.open(f"{DTM}/{z}/{x}/{y}.png").convert("RGB")
            _tiles[(z, x, y)] = (im.size[0], im.load())
        except OSError:
            _tiles[(z, x, y)] = None
    return _tiles[(z, x, y)]

def dem(lng, lat, z=14):
    """The DTM's height (metres) at a point, bilinear on the Terrarium tile of zoom z, as MapLibre reads a terrain."""
    n = 2 ** z
    fx = (lng + 180) / 360 * n
    fy = (1 - math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) / math.pi) / 2 * n
    tx, ty = int(fx), int(fy)
    t = _tile(z, tx, ty)
    if not t:
        raise SystemExit(f"no DTM tile {z}/{tx}/{ty} under {DTM}")
    size, px = t
    x = min(size - 1, max(0, (fx - tx) * size - .5)); y = min(size - 1, max(0, (fy - ty) * size - .5))
    x0, y0 = int(x), int(y); x1, y1 = min(size - 1, x0 + 1), min(size - 1, y0 + 1); u, v = x - x0, y - y0
    h = lambda i, j: (lambda r, g, b: r * 256 + g + b / 256 - 32768)(*px[i, j])
    return (h(x0, y0) * (1 - u) + h(x1, y0) * u) * (1 - v) + (h(x0, y1) * (1 - u) + h(x1, y1) * u) * v

START_LAT, END_LAT = 40.7364, 40.7566     # the tileset has splats from about 40.7363 and the DTM to 40.7577
STEP_M = 10.0
mx = lambda lat: 111320 * math.cos(math.radians(lat)); my = 110574.0

raw = [p for p in json.load(open(here / "path.json")) if START_LAT <= p[1] <= END_LAT]
pts = [raw[0]]
for a, b in zip(raw, raw[1:]):
    n = max(1, math.ceil(math.hypot((b[0] - a[0]) * mx(a[1]), (b[1] - a[1]) * my) / STEP_M))
    pts += [[a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n] for i in range(1, n + 1)]
line = [[round(p[0], 6), round(p[1], 6), round(dem(p[0], p[1]), 1)] for p in pts]

def bearing(a, b):
    return round(math.degrees(math.atan2((b[0] - a[0]) * mx(a[1]), (b[1] - a[1]) * my)) % 360, 1)
b0, b1 = bearing(line[0], line[min(6, len(line) - 1)]), bearing(line[-7], line[-1])
length = sum(math.hypot((b[0] - a[0]) * mx(a[1]), (b[1] - a[1]) * my) for a, b in zip(line, line[1:]))
mid = line[len(line) // 2]
def box(c, w, d):
    dlng = (w / 2) / mx(c[1]); dlat = (d / 2) / my
    return [[c[0] - dlng, c[1] - dlat], [c[0] + dlng, c[1] - dlat], [c[0] + dlng, c[1] + dlat], [c[0] - dlng, c[1] + dlat]]
def behind(p, bearing_deg, metres):
    return [round(p[0] - math.sin(math.radians(bearing_deg)) * metres / mx(p[1]), 6), round(p[1] - math.cos(math.radians(bearing_deg)) * metres / my, 6)]

# Cars stand 0.5 to 2 m over the road in the point cloud (vans to 2.5 m; 1,100 splats within 5 m of the centre line in 0.5 m bins:
# 450 at 1.0-1.5, 270 at 1.5-2.0, 60 at 2.0-2.5, then 50 to 70 per bin to 4.5 m): the camera skims 3 m over the road, over the cars.
EYE_M = 3.0
# The follow's camera stands a lead (height x tan pitch) behind its gaze's first point; the eye before it lands there.
start_at = behind(line[0], b0, EYE_M * math.tan(math.radians(84)))
start_alt = round(dem(start_at[0], start_at[1]) + EYE_M, 1)
plan = {
    "title": "1st Avenue, New York: a drive north at a driver's height",
    "intent": "North up 1st Avenue through Midtown East, from Murray Hill to the United Nations and on, the camera on the road at a driver's height, looking along it.",
    "_note": "The road is OpenStreetMap's; its heights are the dorayaki-nyc-midtown terrain's, which equal the road splats' (see make-plan.py).",
    "defaults": {"max_ground_flow": 6.5},   # a driver's 13 m/s at 2 m: the default flow limit (0.5 per second) would floor the speed at 5 m/s
    "subjects": {"first-avenue": {"name": "1st Avenue, East 27th to East 50th Street", "look_at": [round(mid[0], 6), round(mid[1], 6)], "footprint": box(mid, 60, round(length))}},
    "lines": {"avenue": {"name": "avenue", "path": line}},
    "beats": [
        {"purpose": "From above the south end, looking up the avenue.", "subject": "first-avenue",
         "framing": {"height_m": 160, "pitch_deg": 62}, "motion": {"type": "eye", "at": behind(line[0], b0, 260), "bearing_deg": b0},
         "timing": {"duration_s": 5}},
        {"purpose": "Down onto the road.", "subject": "first-avenue",
         "framing": {"pitch_deg": 84}, "motion": {"type": "eye", "at": start_at, "bearing_deg": b0, "alt_m": start_alt, "speed_mps": 40},
         "timing": {"pace": 2}},
        {"purpose": "Up the avenue, north, past the United Nations.", "subject": "first-avenue",
         "framing": {"height_m": EYE_M, "pitch_deg": 84}, "motion": {"type": "follow", "line": "avenue", "smooth_m": 40, "speed_mps": 13},
         "timing": {"join_s": 3}},
    ],
}
out = here / "plan.json"
out.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n")
print("plan.json:", len(line), "points,", round(length), "m, bearings", b0, b1, "heights", min(p[2] for p in line), max(p[2] for p in line))
