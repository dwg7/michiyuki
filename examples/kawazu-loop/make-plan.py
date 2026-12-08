#!/usr/bin/env python3
"""Writes plan.json (the Kawazu loop bridge tour). Run: python3 -I make-plan.py

The line in path.json is Route 414 over the Kawazu-Nanadaru loop bridge
(the Nanadaru viaduct), chained from OpenStreetMap: the ways of route
relation 8824623 that cross the bridge (136570472, 572631456, 136569715,
136569694, 572631455, 136569695, 1558861504, 426177137), taken in relation
order, which runs south to north as drawn, then reversed so the tour
descends, trimmed to the bridge and its approaches, and densified to
about 8 m. The relation order matters: the bridge is a spiral that turns
twice (measured winding about 860 degrees around the loop centre,
including the approaches), and the two turns share junctions in the
graph, so a shortest or straightest chaining threads through the
crossings and misses the loops; the relation's order is the driven one.
OpenStreetMap data is ODbL; see the README's credit.

The bridge leaves the hillside: the elevation model under the line is
the valley, not the deck. The framing height is 110 m, because at 40 m
the compiled camera fell below the modelled ground where the line
passes under its own upper turn (the ground envelope reads the hillside
the upper road is cut into). The descent is one follow: splitting it at
the loops, with or without a stop, made the joints whip the camera
(measured peaks over 140 m/s at a follow-to-orbit joint), while the
single follow's speed plan slows it to 6-7 m/s inside the turns on its
own. The pitch is 40, a short look-ahead of 92 m: at 60 (191 m) the gaze
entering the first turn was already around it and the bearing peaked at
25.2 degrees per second; at 40 the peak is 19.3, still over the 15
limit, at the same place (see the README). The rest of the flight is
inside every limit.
"""
import json, math, os
here = os.path.dirname(os.path.abspath(__file__))
road = json.load(open(os.path.join(here, "path.json")))
def rect(lng, lat, half_m):
    dx = half_m / (111320 * math.cos(math.radians(lat))); dy = half_m / 110540
    return [[lng - dx, lat - dy], [lng + dx, lat - dy], [lng + dx, lat + dy], [lng - dx, lat + dy]]
K, L = 111320 * math.cos(math.radians(34.79)), 110540
def seg(a, b):
    return math.hypot((b[0] - a[0]) * K, (b[1] - a[1]) * L)
def behind(path, metres):
    (x0, y0), (x1, y1) = path[0], path[1]
    dx, dy = (x1 - x0) * K, (y1 - y0) * L
    d = math.hypot(dx, dy)
    return [x0 - dx / d * metres / K, y0 - dy / d * metres / L], math.degrees(math.atan2(dx, dy)) % 360
H, PITCH = 110, 40
lead = H * math.tan(math.radians(PITCH))
start, bearing0 = behind(road, lead)
end = road[-1]
plan = {
    "_note": "Kawazu loop bridge: Route 414's double loop (the Nanadaru viaduct) in Kawazu, Shizuoka, flown the way the road goes: in from the Amagi side, twice round the spiral, out to the Kawazu side. The line is OpenStreetMap's, chained in route-relation order (see make-plan.py); heights are over the elevation model, which under a bridge is the valley, not the deck.",
    "title": "Kawazu loop bridge",
    "intent": "The whole spiral from across the river, then down it: in over the approach, twice round as the road descends, and out along the valley, looking back at the end.",
    "subjects": {
        "loop-bridge": {"name": "Kawazu-Nanadaru loop bridge (Nanadaru viaduct), Route 414", "footprint": rect(138.9387, 34.7920, 75), "look_at": [138.9387, 34.7920], "structure": {"radius_m": 70, "top_m": 240}},
    },
    "lines": {
        "route-414": {"name": "Route 414 over the loop bridge, Amagi side to Kawazu side (OpenStreetMap, route relation 8824623)", "path": road},
    },
    "defaults": {"pitch_deg": 60, "max_ground_flow": 1.5},
}
plan["beats"] = [
    {"purpose": "The whole spiral from the north-west, across the river.", "subject": "loop-bridge", "framing": {"height_m": 200, "pitch_deg": 65},
     "motion": {"type": "eye", "at": [138.9330, 34.7960], "bearing_deg": 130}, "timing": {"duration_s": 6}},
    {"purpose": "Across and down to the road's start, above the north approach.", "subject": "loop-bridge", "framing": {"height_m": H, "pitch_deg": PITCH},
     "motion": {"type": "eye", "at": [round(start[0], 6), round(start[1], 6)], "bearing_deg": round(bearing0, 1), "speed_mps": 60}, "timing": {"pace": 2}},
    {"purpose": "Down the road: in over the approach, twice round the spiral as it descends, and out along the valley.", "subject": "loop-bridge",
     "framing": {"height_m": H, "pitch_deg": PITCH}, "timing": {"join_s": 4},
     "motion": {"type": "follow", "line": "route-414", "speed_mps": 20, "swing_s": 4, "smooth_m": 30}},
    {"purpose": "Pull up beyond the exit, turning half-way back.", "subject": "loop-bridge", "framing": {"height_m": 150, "pitch_deg": 62},
     "motion": {"type": "eye", "at": [round(end[0] + 0.0006, 6), round(end[1] - 0.0006, 6)], "bearing_deg": 230, "speed_mps": 40}, "timing": {"pace": 1.2, "join_s": 3}},
    {"purpose": "Pull up and back: the whole spiral, the way it came.", "subject": "loop-bridge", "framing": {"height_m": 210, "pitch_deg": 58},
     "motion": {"type": "eye", "at": [round(end[0] + 0.0012, 6), round(end[1] - 0.0010, 6)], "bearing_deg": 318, "speed_mps": 40}, "timing": {"pace": 1.0, "join_s": 5}},
]
json.dump(plan, open(os.path.join(here, "plan.json"), "w"), indent=1, ensure_ascii=False)
print("lead", round(lead), "m; start", [round(c, 6) for c in start], "bearing", round(bearing0, 1))
