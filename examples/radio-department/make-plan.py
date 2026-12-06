#!/usr/bin/env python3
"""Writes plan.json (the radio department tour over Akihabara). The road is Chuo-dori from GSI's optimized vector tiles (RdCL, 19.5 m or wider,
chained south from its north end; kept in path.json); the buildings' heights were measured in the splat tiles (tile-tops). Run: python3 -I make-plan.py"""
import json, math, os
here = os.path.dirname(os.path.abspath(__file__))
road = json.load(open(os.path.join(here, "path.json")))
def rect(lng, lat, half_m):
    dx = half_m / (111320 * math.cos(math.radians(lat))); dy = half_m / 110540
    return [[lng - dx, lat - dy], [lng + dx, lat - dy], [lng + dx, lat + dy], [lng - dx, lat + dy]]
K, L = 111320 * math.cos(math.radians(35.7)), 110540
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
# The tiles are at home at map zoom 17 to 18 (hfu, 2026-12-06): the run is seen from about 320 m, zoom 17.9, with the gaze close to level.
H, PITCH = 56, 80
lead = H * math.tan(math.radians(PITCH))
start, bearing0 = behind(road, lead)
joints = json.load(open(os.path.join(here, "joints.json"))) if os.path.exists(os.path.join(here, "joints.json")) else None
plan = {
    "_note": "Radio department: a short tour over Akihabara, a benchmark of michiyuki's range, flown along Chuo-dori. Comfort limits are measured here, not kept (check()).",
    "title": "Radio department",
    "intent": "Down from high over Suehirocho, along Chuo-dori between the buildings, the radio buildings seen sideways, out over Manseibashi.",
    "subjects": {
        "suehirocho": {"name": "Suehirocho, the north end of Chuo-dori", "footprint": rect(139.77179, 35.7033, 60), "look_at": [139.77179, 35.7033]},
        "radio-kaikan": {"name": "Akihabara Radio Kaikan", "footprint": rect(139.77130, 35.69785, 14), "look_at": [139.77130, 35.69785], "structure": {"radius_m": 25, "top_m": 64}},
        "radio-depart": {"name": "Tokyo Radio Department Store", "footprint": rect(139.77185, 35.69820, 14), "look_at": [139.77185, 35.69820], "structure": {"radius_m": 25, "top_m": 60}},
        "manseibashi": {"name": "Manseibashi", "footprint": rect(139.77090, 35.69725, 20), "look_at": [139.77090, 35.69725], "structure": {"radius_m": 30, "top_m": 19}},
        "akihabara-station": {"name": "JR Akihabara station", "footprint": rect(139.77312, 35.69834, 30), "look_at": [139.77312, 35.69834], "structure": {"radius_m": 30, "top_m": 25}},
    },
    "lines": {"chuodori": {"name": "Chuo-dori, Suehirocho to Manseibashi (GSI optimized vector tiles, RdCL)", "path": road}},
    "defaults": {"pitch_deg": 60, "max_ground_flow": 1.5},
}
# The camera of the follow at its start, and where it will come to rest at its end: the eyes before and after begin and end there.
north = [start[0] - 0.0004 * math.sin(math.radians(bearing0)), start[1] + 0.0050]
plan["beats"] = [
    {"purpose": "High over Suehirocho, looking down the street.", "subject": "suehirocho", "framing": {"height_m": 190, "pitch_deg": 60},
     "motion": {"type": "eye", "at": [round(north[0], 6), round(north[1], 6)], "bearing_deg": round(bearing0)}, "timing": {"duration_s": 3}},
    {"purpose": "Dive into the street.", "subject": "suehirocho", "framing": ({"pitch_deg": joints["start"]["pitch_deg"]} if joints else {"height_m": H, "pitch_deg": PITCH}),
     "motion": ({"type": "eye", "at": joints["start"]["at"], "alt_m": joints["start"]["alt_m"], "bearing_deg": joints["start"]["bearing_deg"], "speed_mps": 90} if joints else {"type": "eye", "at": [round(start[0], 6), round(start[1], 6)], "bearing_deg": round(bearing0, 1), "speed_mps": 90}), "timing": {"pace": 4}},
    {"purpose": "Run between the buildings; the radio buildings seen sideways as they pass.", "subject": "suehirocho", "framing": {"height_m": H, "pitch_deg": PITCH},
     "motion": {"type": "follow", "line": "chuodori", "speed_mps": 20, "swing_s": 1.5,
                "landmarks": [{"subject": "radio-kaikan", "near_m": 120, "far_m": 280}, {"subject": "radio-depart"}, {"subject": "akihabara-station"}, {"subject": "manseibashi"}]}},
]
# Where the follow comes to rest: the camera_at and bearing of its report (michiyuki compile; from that camera to the line's end).
rest, bearing1 = [139.77091, 35.69702], 184.3
plan["beats"] += [
    {"purpose": "Where the run comes to rest, past Manseibashi.", "subject": "manseibashi", "framing": ({"pitch_deg": joints["rest"]["pitch_deg"]} if joints else {"height_m": H, "pitch_deg": PITCH}),
     "motion": ({"type": "eye", "at": joints["rest"]["at"], "alt_m": joints["rest"]["alt_m"], "bearing_deg": joints["rest"]["bearing_deg"]} if joints else {"type": "eye", "at": [round(rest[0], 6), round(rest[1], 6)], "bearing_deg": round(bearing1, 1)}), "timing": {"duration_s": 0.5}},
    {"purpose": "Pull up and back: the whole street, the way it came.", "subject": "manseibashi", "framing": {"height_m": 260, "pitch_deg": 55},
     "motion": {"type": "eye", "at": [round(rest[0] + 0.0004, 6), round(rest[1] - 0.0020, 6)], "bearing_deg": round((bearing1 + 180) % 360, 1), "speed_mps": 40}, "timing": {"pace": 2}},
]
json.dump(plan, open(os.path.join(here, "plan.json"), "w"), indent=1, ensure_ascii=False)
print("lead", round(lead), "m; start", [round(c, 6) for c in start], "bearing", round(bearing0, 1))

