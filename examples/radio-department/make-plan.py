#!/usr/bin/env python3
"""Writes plan.json (the radio department tour over Akihabara, v4). The road is Chuo-dori from GSI's optimized vector tiles (RdCL, 19.5 m or wider,
chained south from its north end; kept in path.json); the buildings' heights were measured in the splat tiles (tile-tops). Run: python3 -I make-plan.py

v4 (2026-12-08), from the measured diagnosis of v3 (95.3 s: the dive peaked at 129.7 m/s against its stated 90, the pull up turned at
25.2 degrees per second, and the run's landmarks crowded into 50-55 s):
- the dive's pace is 3, not 4: its duration is set by the eye's acceleration limit at pace, and pace 4 made the flight peak at 1.44 times
  its stated speed. At pace 3 the peak is measured at about 1.1 times (see the README's table).
- the run is two follows with a stop at Radio Kaikan between them: the road is split where the first follow's camera comes to rest
  beside the Kaikan (the split point plus one lead), and the stop is the recipes' orbit, a quarter of the way round the building.
- all four landmarks ride the first follow, under one window (set by the first of them, the station), so the three looks that
  crowded into 50-55 s are spread over the whole run in; Manseibashi is looked at from 250 m out, its top at eye level (in the
  second follow the camera passes 14 m from the bridge, and a swing there whipped the pitch to 21 degrees per second in testing,
  so the run out keeps no landmark); the station's look-at point is its Chuo-dori side, not its centre (the gaze came no closer
  than 121 m to the centre, which stands some 170 m east of the street).
- the pull up is two eye flights, turning half-way each, at pace 1.5: one flight turned 178 degrees at 25 degrees per second.
"""
import json, math, os
here = os.path.dirname(os.path.abspath(__file__))
road = json.load(open(os.path.join(here, "path.json")))
def rect(lng, lat, half_m):
    dx = half_m / (111320 * math.cos(math.radians(lat))); dy = half_m / 110540
    return [[lng - dx, lat - dy], [lng + dx, lat - dy], [lng + dx, lat + dy], [lng - dx, lat + dy]]
K, L = 111320 * math.cos(math.radians(35.7)), 110540
def seg(a, b):
    return math.hypot((b[0] - a[0]) * K, (b[1] - a[1]) * L)
def behind(path, metres):
    """The point `metres` behind the line's start, along its first piece."""
    (x0, y0), (x1, y1) = path[0], path[1]
    dx, dy = (x1 - x0) * K, (y1 - y0) * L
    d = math.hypot(dx, dy)
    return [x0 - dx / d * metres / K, y0 - dy / d * metres / L], math.degrees(math.atan2(dx, dy)) % 360
def ahead(path, metres):
    """The point `metres` before the line's end, and the bearing there."""
    (x0, y0), (x1, y1) = path[-2], path[-1]
    dx, dy = (x1 - x0) * K, (y1 - y0) * L
    d = math.hypot(dx, dy)
    return [x1 - dx / d * metres / K, y1 - dy / d * metres / L], math.degrees(math.atan2(dx, dy)) % 360
# The tiles are at home at map zoom 17 to 18 (hfu, 2026-12-06), and the run should hit hard: 44 m up (v2 was 56 m) with the gaze 250 m ahead and
# close to level (zoom 18.3 at the look-at point).
H, PITCH = 44, 80
lead = H * math.tan(math.radians(PITCH))
start, bearing0 = behind(road, lead)
# The split of the road for the stop at Radio Kaikan: the first follow's camera comes to rest one lead before its line's end, so the line
# ends one lead past the Kaikan's closest point on the road (arc 634 m), and the second follow's camera starts where the first one's rests.
arc = [0.0]
for i in range(1, len(road)):
    arc.append(arc[-1] + seg(road[i - 1], road[i]))
kaikan = min(range(len(road)), key=lambda i: seg(road[i], [139.77130, 35.69785]))
split = min(range(len(road)), key=lambda i: abs(arc[i] - (arc[kaikan] + lead)))
north_road, south_road = road[:split + 1], road[split:]
plan = {
    "_note": "Radio department: a short tour over Akihabara, a benchmark of michiyuki's range, flown along Chuo-dori. v4: the dive's pace is set from its measured overshoot, the run stops at Radio Kaikan for an orbit, and the pull up is two gentler flights; what check() still reports is in the README.",
    "title": "Radio department",
    "intent": "Down from high over Suehirocho, along Chuo-dori between the buildings, a stop at Radio Kaikan, the radio buildings seen sideways, out over Manseibashi.",
    "subjects": {
        "suehirocho": {"name": "Suehirocho, the north end of Chuo-dori", "footprint": rect(139.77179, 35.7033, 60), "look_at": [139.77179, 35.7033]},
        "radio-kaikan": {"name": "Akihabara Radio Kaikan", "footprint": rect(139.77130, 35.69785, 14), "look_at": [139.77130, 35.69785], "structure": {"radius_m": 25, "top_m": 64}},
        "radio-depart": {"name": "Tokyo Radio Department Store", "footprint": rect(139.77185, 35.69820, 14), "look_at": [139.77185, 35.69820], "structure": {"radius_m": 25, "top_m": 60}},
        "manseibashi": {"name": "Manseibashi", "footprint": rect(139.77090, 35.69725, 20), "look_at": [139.77090, 35.69725], "structure": {"radius_m": 30, "top_m": 19}},
        # The station's look-at point is its Chuo-dori side (the west edge of its footprint), not its centre: the centre stands some 170 m
        # east of the street and the run's gaze came no closer than 121 m to it.
        "akihabara-station": {"name": "JR Akihabara station", "footprint": rect(139.77312, 35.69834, 30), "look_at": [139.77285, 35.69834], "structure": {"radius_m": 30, "top_m": 25}},
    },
    "lines": {
        "chuodori-north": {"name": "Chuo-dori, Suehirocho to Radio Kaikan (GSI optimized vector tiles, RdCL)", "path": north_road},
        "chuodori-south": {"name": "Chuo-dori, Radio Kaikan to the Sudacho bend (GSI optimized vector tiles, RdCL)", "path": south_road},
    },
    "defaults": {"pitch_deg": 60, "max_ground_flow": 1.5},
}
# The joints are smooth (`timing.join_s`): the camera leaves one beat early and joins the next late along a curve that keeps their positions and
# speeds. An eye after the follow flies from the follow's rest pose.
north = [start[0] - 0.0004 * math.sin(math.radians(bearing0)), start[1] + 0.0050]
end = road[-1]
plan["beats"] = [
    {"purpose": "High over Suehirocho, looking down the street.", "subject": "suehirocho", "framing": {"height_m": 170, "pitch_deg": 60},
     "motion": {"type": "eye", "at": [round(north[0], 6), round(north[1], 6)], "bearing_deg": round(bearing0)}, "timing": {"duration_s": 3}},
    {"purpose": "Dive into the street.", "subject": "suehirocho", "framing": {"height_m": H, "pitch_deg": PITCH},
     "motion": {"type": "eye", "at": [round(start[0], 6), round(start[1], 6)], "bearing_deg": round(bearing0, 1), "speed_mps": 90}, "timing": {"pace": 3}},
    {"purpose": "Run between the buildings to Radio Kaikan; the station, the radio department store and the Kaikan seen sideways as they pass, and Manseibashi's top ahead as the run slows.", "subject": "suehirocho",
     "framing": {"height_m": H, "pitch_deg": PITCH}, "timing": {"join_s": 4},
     "motion": {"type": "follow", "line": "chuodori-north", "speed_mps": 20, "swing_s": 2.5,
                "landmarks": [{"subject": "akihabara-station", "near_m": 150, "far_m": 350}, {"subject": "radio-depart"}, {"subject": "radio-kaikan"}, {"subject": "manseibashi", "height_share": 1.0}]}},
    {"purpose": "Stop at Radio Kaikan: a quarter of the way round it, from the street side to its north, ending looking down the street.", "subject": "radio-kaikan",
     "framing": {"fill": 0.6, "height_m": H, "from": {"bearing_deg": 90}}, "timing": {"pace": 4, "join_s": 8},
     "motion": {"type": "orbit", "sweep_deg": 90}},
    {"purpose": "Run on, out over Manseibashi.", "subject": "suehirocho",
     "framing": {"height_m": H, "pitch_deg": PITCH}, "timing": {"join_s": 6},
     "motion": {"type": "follow", "line": "chuodori-south", "speed_mps": 20, "swing_s": 2.5}},
    {"purpose": "Pull up and turn half-way back, over the station side.", "subject": "manseibashi", "framing": {"height_m": 140, "pitch_deg": 65},
     "motion": {"type": "eye", "at": [139.7712, 35.6952], "bearing_deg": 95, "speed_mps": 40}, "timing": {"pace": 1.5, "join_s": 3}},
    {"purpose": "Pull up and back: the whole street, the way it came.", "subject": "manseibashi", "framing": {"height_m": 240, "pitch_deg": 55},
     "motion": {"type": "eye", "at": [round(end[0] + 0.0005, 6), round(end[1] - 0.0004, 6)], "bearing_deg": 8, "speed_mps": 40}, "timing": {"pace": 1.5, "join_s": 5}},
]
json.dump(plan, open(os.path.join(here, "plan.json"), "w"), indent=1, ensure_ascii=False)
print("lead", round(lead), "m; start", [round(c, 6) for c in start], "bearing", round(bearing0, 1), "; split at road point", split, "arc", round(arc[split]), "m")
