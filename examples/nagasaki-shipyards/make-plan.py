#!/usr/bin/env python3
"""Build plan.json for the Nagasaki shipyard tour.

Fifteen yards from Fukahori, at the south end of Nagasaki harbour, to
Tabira in Hirado: every yard in the verified inventory (measured
against the dorayaki prefecture tileset, 2026-12-09 — all fifteen are
in dense splat coverage), in coastal order, in one tour of at most
twenty minutes.

The shape is the flight tour's, at harbour scale. Each yard gets an
orbit; the legs between yards are follows whose framing keys climb,
cruise and descend — the altitude comes with the speed. In the harbour
the hops stay near 100 m and under 300 km/h; the long legs cruise at
300-600 m, the fastest at 555 m/s (1,998 km/h, pace 3) — inside the
owner's 1,200-2,000 km/h for long legs, with the acceleration the
format's own limits plan (2.5 x pace^2). Signature beats on top of the
orbits: a follow the length of Koyagi's 990 m dock, a crane up at
Mitsubishi, at Oshima, at SSK and at Hirado, and the long way round
the Mitsubishi plant (a full circle and more: the tour arrives from
the south-east and leaves to the north-west, so the orbit turns 393
degrees rather than cut across its own joints).

Joints are pose-matched, which is most of the design. A follow comes
to rest with its camera one lead (height x tan pitch) before its
line's end, looking along its last segment; an orbit starts with its
camera one radius before its subject, looking along its start
bearing. So each orbit's start bearing is the arriving follow's last
heading, each follow's first segment leaves along the orbit's end
bearing (an exit point a few hundred metres out, where the route
itself does not already go that way), and the follows' boundary keys
take the pitch whose lead is the orbit's radius, atan(r / h), at the
height that puts the camera at the orbit's altitude: the key height
is the orbit's altitude minus the ground envelope the compiler finds
at that boundary, which is 1-8 m on the open aprons but 30-85 m where
a yard stands against a slope (Izutsu's valley, the Naminohira shore,
Hirado's hillside). RADII and the boundary key heights below are
measured — compile, read the compiler's ranges, sample the timeline's
raw boundary poses, adjust — not estimated: the first pass used
estimates and the joints showed it (bearing swings up to 175 degrees,
51 degrees per second, and an orbit that ran 79 m into a hillside).

Two cautions the measurements taught. A short exit segment is erased
by a long smoothing window: the Nakazato departure (smooth_m 3,000)
ignored its 400 m exit point and started 175 degrees off the orbit's
end bearing, so Nakazato's orbit turns 375 degrees and the leg leaves
on its natural heading, north-west over the sea. And the lead may not
change too fast along a line (the compiler bounds it), above all
where smoothing cuts a corner and compresses the arc: the short
Maehata-to-SSK hop splits its lead change over a mid key and takes a
gentler arrival pitch than the orbit's own, sliding the last stretch
along the view axis instead.

Clusters share a stop but frame each yard. In Tomachi the leg itself
does the work: its line runs through Shimabara Dock's berth, so the
gaze crosses the yard as it passes (a landmark's gaze would not let
go in time — the two yards stand 380 m apart, and the camera comes to
rest between them), then ends at Izutsu, which gets the orbit. Nagasaki Zosen
and Shinnaga are one block with one 86 m structure between them: one
orbit round a footprint that covers both, and the departing leg rests
its gaze on Shinnaga as it leaves. Maehata and SSK get an orbit each,
joined by a short follow that swings west around the point.

Orbit radii are held to what the terrain allows: an orbit's camera
flies its circle at one height, and a wide circle at a hill-backed
yard runs into the hillside — the check found the Mitsubishi orbit
87 m below the ground at radius 912 m, so the plant is framed tighter
(fill 1.6: the subject overflows the frame) at some 570 m. Koyagi and
Oshima, with water on the hill side, keep their wide circles.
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

def box(centre, w_m, d_m):
    dlng = (w_m / 2) / (111000 * math.cos(math.radians(centre[1])))
    dlat = (d_m / 2) / 111000
    return [[centre[0] - dlng, centre[1] - dlat], [centre[0] + dlng, centre[1] - dlat],
            [centre[0] + dlng, centre[1] + dlat], [centre[0] - dlng, centre[1] + dlat]]

def offset(pt, bearing_deg, metres):
    e = math.sin(math.radians(bearing_deg)) * metres
    n = math.cos(math.radians(bearing_deg)) * metres
    return [pt[0] + e / (111000 * math.cos(math.radians(pt[1]))), pt[1] + n / 111000]

# The yards: look-at point, footprint (m wide x m deep), standing top (metres above sea
# level, measured in the tileset) and its radius. None for Hirado: its high splats are
# the hillside behind the yard, not a crane. Nagasaki Zosen's look-at and footprint are
# the Naminohira pair's: Shinnaga is 40 m away on the same block.
YARDS = {
    "fukuoka":       ("Fukuoka Zosen, Nagasaki plant (the berth)", [129.8340, 32.6892], 300, 220, (99, 160)),
    "watanabe":      ("Watanabe Zosen, Doinokubi", [129.8349, 32.6975], 250, 200, (88, 150)),
    "koyagi":        ("Oshima Zosen, Koyagi plant", [129.8220, 32.7020], 700, 450, (95, 200)),
    "shimabara":     ("Shimabara Dock, Tomachi plant", [129.8562, 32.7223], 200, 160, (67, 160)),
    "izutsu":        ("Izutsu Zosen, Tomachi", [129.8596, 32.7214], 200, 160, (67, 170)),
    "nagasaki-zosen": ("Nagasaki Zosen and Shinnaga, Naminohira", [129.86625, 32.73275], 320, 200, (86, 150)),
    "shinnaga":      ("Shinnaga (Shincho Dock), Naminohira", [129.8664, 32.7326], 250, 180, (86, 150)),
    "mhi":           ("Mitsubishi Heavy Industries, Nagasaki main plant", [129.8525, 32.7425], 800, 350, (72, 250)),
    "oshima":        ("Oshima Zosen, main yard", [129.6320, 33.0490], 700, 450, (98, 200)),
    "hario-towers":  ("The Hario towers", [129.751429, 33.066891], 120, 120, (165, 120)),
    "okishin":       ("Okishin Senpaku Kogyo, Uragashira plant", [129.7543, 33.1012], 250, 200, (56, 170)),
    "ito":           ("Ito Tekko Zosen, Okinoshima", [129.7489, 33.1446], 150, 120, (47, 150)),
    "maehata":       ("Maehata Zosen, Hizukushi", [129.7251, 33.1487], 200, 160, (62, 150)),
    "ssk":           ("SSK, Sasebo Heavy Industries", [129.7225, 33.1505], 600, 350, (55, 250)),
    "nakazato":      ("Nakazato Zosen, Ainoura", [129.6540, 33.1943], 150, 120, (37, 120)),
    "hirado":        ("Hirado Tekko Zosen, Tabira", [129.5387, 33.3742], 200, 160, None),
}
L = {k: v[1] for k, v in YARDS.items()}

subjects = {}
for key, (name, look, w, d, standing) in YARDS.items():
    s = {"name": name, "look_at": look, "footprint": box(look, w, d)}
    if standing:
        s["structure"] = {"radius_m": standing[1], "top_m": standing[0]}
    subjects[key] = s

# Orbits: fill, fill_by, height_m (above the subject's ground), start bearing (the
# arriving follow's last heading), sweep (ending on the departure's first heading),
# pace. RADII: the radius the compiler solved for each, measured — the follows'
# boundary pitches are atan(RADII / height), so their leads land on the orbit circle.
ORBITS = {
    "fukuoka":       (0.85, None,    120, 180, 180, 2.2),
    "watanabe":      (0.85, None,    115,   3, 232, 2.2),
    "koyagi":        (1.4,  "width", 150, 337, 203, 2.4),
    "izutsu":        (0.85, None,    100,  94, 291, 2.3),
    "nagasaki-zosen": (0.85, None,   120,  28, 282, 2.4),
    "mhi":           (1.9,  "width", 165, 310, 393, 2.2),
    "oshima":        (1.0,  "width", 170, 331, 200, 2.1),
    "okishin":       (0.85, None,    100,  11, 220, 1.8),
    "ito":           (0.85, None,     80,  10, 188, 2.0),
    "maehata":       (0.85, None,     95, 303, 256, 2.0),
    "ssk":           (1.15, "width", 140,  14, 191, 1.9),
    "nakazato":      (0.85, None,     70, 308, 375, 2.6),
    "hirado":        (0.85, None,    115, 340, 360, 2.2),
}
RADII = {"fukuoka": 438, "watanabe": 345, "koyagi": 690, "izutsu": 279, "nagasaki-zosen": 404,
         "mhi": 556, "oshima": 868, "okishin": 349, "ito": 208, "maehata": 277, "ssk": 600,
         "nakazato": 213, "hirado": 273}

lines, beats = {}, []

def orbit(subject, purpose, join_s=None):
    fill, fill_by, h, start, sweep, pace = ORBITS[subject]
    framing = {"fill": fill, "height_m": h, "from": {"bearing_deg": start}}
    if fill_by:
        framing["fill_by"] = fill_by
    timing = {"pace": pace}
    if join_s:
        timing["join_s"] = join_s
    beats.append({"purpose": purpose, "subject": subject, "framing": framing,
                  "motion": {"type": "orbit", "sweep_deg": sweep}, "timing": timing})

def follow(name, purpose, subject, wps, step_km, speed_mps, pace, smooth_m, keys,
           join_s=None, landmarks=None, swing_s=None):
    """keys: (waypoint, key height_m, pitch_deg) — at a yard boundary the height puts
    the camera at the orbit's (or crane's) altitude over the measured envelope, and
    the pitch's lead is the orbit's radius."""
    line = densify(wps, step_km)
    lines[name] = {"name": name, "path": line}
    framing_at = [{"point": index_of(line, pt) + 1, "height_m": kh, "pitch_deg": pitch}
                  for pt, kh, pitch in keys]
    framing = {"height_m": framing_at[0]["height_m"], "pitch_deg": framing_at[0]["pitch_deg"]}
    motion = {"type": "follow", "line": name, "speed_mps": speed_mps, "framing_at": framing_at, "smooth_m": smooth_m}
    if landmarks:
        motion["landmarks"] = landmarks
    if swing_s:
        motion["swing_s"] = swing_s
    timing = {"pace": pace}
    if join_s:
        timing["join_s"] = join_s
    beats.append({"purpose": purpose, "subject": subject, "framing": framing, "motion": motion, "timing": timing})

def crane(subject, purpose, height_m, duration_s, join_s=None):
    timing = {"duration_s": duration_s, "pace": 1}
    if join_s:
        timing["join_s"] = join_s
    beats.append({"purpose": purpose, "subject": subject, "framing": {"height_m": height_m},
                  "motion": {"type": "crane"}, "timing": timing})

def hold(subject, purpose, duration_s, join_s=None):
    timing = {"duration_s": duration_s}
    if join_s:
        timing["join_s"] = join_s
    beats.append({"purpose": purpose, "subject": subject, "motion": {"type": "hold"}, "timing": timing})

def opitch(subject, height_m=None):
    """The pitch whose lead is the subject's orbit radius, at the orbit's height
    (or at a crane height over it)."""
    h = height_m if height_m is not None else ORBITS[subject][2]
    return round(math.degrees(math.atan2(RADII[subject], h)))

# --- Nagasaki harbour -------------------------------------------------------
orbit("fukuoka", "Open on Fukuoka Zosen's berth at Fukahori, under its 99 m crane.")
follow("fukuoka-to-watanabe", "A short hop north along the harbour's south shore to Watanabe.",
       "watanabe", [L["fukuoka"], L["watanabe"]], 0.3, 70, 2.2, 400,
       keys=[(L["fukuoka"], 110, opitch("fukuoka")), (L["watanabe"], 110, opitch("watanabe"))], join_s=5)
orbit("watanabe", "Round Watanabe Zosen at Doinokubi, its dome-roof shed and the waterfront structure.", join_s=7)
follow("watanabe-to-koyagi", "Out of Doinokubi and west across the harbour mouth to the Koyagi shore.",
       "koyagi", [L["watanabe"], offset(L["watanabe"], 235, 250), [129.8275, 32.6955], [129.8235, 32.6985], L["koyagi"]], 0.3, 70, 2.2, 500,
       keys=[(L["watanabe"], 110, opitch("watanabe")), ([129.8275, 32.6955], 130, 74),
             (L["koyagi"], 147, 77)], join_s=5)
orbit("koyagi", "Round the Koyagi plant: the 990 m building dock and the 1,200 t Goliath crane.", join_s=7)
follow("koyagi-dock", "The length of the building dock from its north end, at crane height.",
       "koyagi", [[129.8218, 32.7065], [129.8222, 32.7022], [129.8232, 32.6998], [129.8245, 32.6970]], 0.15, 30, 2.0, 250,
       keys=[([129.8218, 32.7065], 150, 72), ([129.8245, 32.6970], 110, 62)], join_s=6)
follow("koyagi-to-izutsu", "Away from the dock, north up the harbour to Tomachi: past Shimabara Dock, its gaze on the yard, and on to Izutsu.",
       "izutsu", [[129.8245, 32.6970], offset([129.8245, 32.6970], 156, 350), [129.8300, 32.6945], [129.8380, 32.7050], [129.8400, 32.7130], L["shimabara"], L["izutsu"]],
       0.4, 65, 2.0, 900,
       keys=[([129.8245, 32.6970], 110, 62), ([129.8400, 32.7130], 150, 64),
             (L["izutsu"], 65, opitch("izutsu"))], join_s=5)
orbit("izutsu", "Round Izutsu Zosen in Tomachi, against its steep valley.", join_s=7)
follow("izutsu-to-nagasaki-zosen", "North across the inner harbour to Naminohira.",
       "nagasaki-zosen", [L["izutsu"], offset(L["izutsu"], 25, 400), L["nagasaki-zosen"]], 0.3, 70, 2.4, 400,
       keys=[(L["izutsu"], 80, opitch("izutsu")), (L["nagasaki-zosen"], 100, opitch("nagasaki-zosen"))], join_s=5)
orbit("nagasaki-zosen", "Round the Naminohira block: Nagasaki Zosen and Shinnaga under their shared 86 m structure.", join_s=7)
follow("naminohira-to-mhi", "North to the head of the harbour and the Mitsubishi plant, the gaze resting on Shinnaga as it leaves.",
       "mhi", [L["nagasaki-zosen"], L["mhi"]], 0.3, 85, 2.4, 400,
       keys=[(L["nagasaki-zosen"], 70, opitch("nagasaki-zosen")), (L["mhi"], 125, opitch("mhi"))],
       landmarks=[{"subject": "shinnaga", "near_m": 200, "far_m": 600}], swing_s=3, join_s=5)
orbit("mhi", "Round the Mitsubishi main plant: the Tategami dock strip and its cranes, the Giant Cantilever Crane among them — the long way round, a full circle and more.", join_s=7)
crane("mhi", "Rise over the plant for the wide look down the harbour.", 190, 8, join_s=4)

# --- The long leg north: Nagasaki to Oshima ---------------------------------
follow("mhi-to-oshima", "West out of the harbour mouth, then climb and cruise the west coast of the Nishisonogi peninsula at 520 m, down to Oshima.",
       "oshima", [L["mhi"], [129.8380, 32.7550], [129.8200, 32.7900], [129.7200, 32.8750], [129.6550, 33.0150], L["oshima"]],
       3.0, 185, 3.0, 3000,
       keys=[(L["mhi"], 85, 80), ([129.7200, 32.8750], 515, 70),
             ([129.6550, 33.0150], 245, 64), (L["oshima"], 141, opitch("oshima"))], join_s=6)
orbit("oshima", "Round the Oshima main yard: the bulk-carrier berths and the Goliath crane, 98 m at the south end.", join_s=7)
crane("oshima", "Rise over the yard for the wide look back down the coast.", 200, 8, join_s=4)

# --- Hario and Sasebo --------------------------------------------------------
follow("oshima-to-okishin", "South out of the yard, then east across the bay, past the Hario towers, down to Okishin at Uragashira.",
       "okishin", [L["oshima"], offset(L["oshima"], 171, 700), [129.6850, 33.0550], L["okishin"]],
       1.0, 120, 2.8, 1500,
       keys=[(L["oshima"], 182, opitch("oshima", 200)), ([129.6850, 33.0550], 315, 66),
             (L["okishin"], 45, opitch("okishin"))],
       landmarks=[{"subject": "hario-towers", "near_m": 500, "far_m": 1200}], swing_s=4, join_s=6)
orbit("okishin", "Round Okishin at Uragashira, the light-alloy yard on the Hario shore.", join_s=7)
follow("okishin-to-ito", "South out of the yard, then swing west and north over the bay to Ito Tekko.",
       "ito", [L["okishin"], offset(L["okishin"], 201, 250), [129.7420, 33.1120], L["ito"]],
       0.6, 90, 2.2, 1200,
       keys=[(L["okishin"], 60, opitch("okishin")), ([129.7420, 33.1120], 170, 64),
             (L["ito"], 74, opitch("ito"))], join_s=7)
orbit("ito", "Ito Tekko: the closest subject on the tour, a clean slipway apron.", join_s=7)
follow("ito-to-maehata", "Out over the harbour and west along the Sasebo shore to Maehata.",
       "maehata", [L["ito"], offset(L["ito"], 198, 300), [129.7430, 33.1390], L["maehata"]], 0.4, 75, 2.0, 500,
       keys=[(L["ito"], 50, opitch("ito")), (L["maehata"], 80, opitch("maehata"))], join_s=5)
orbit("maehata", "Round Maehata Zosen at Hizukushi, its 62 m structure on the yard.", join_s=7)
follow("maehata-to-ssk", "South out of Maehata, then swing west and north up to SSK.",
       "ssk", [L["maehata"], offset(L["maehata"], 199, 300), [129.7205, 33.1480], L["ssk"]], 0.2, 20, 1.4, 600,
       keys=[(L["maehata"], 80, opitch("maehata")), ([129.7205, 33.1480], 105, 72), (L["ssk"], 134, 72)], join_s=5)
orbit("ssk", "SSK: the long way round the old naval arsenal's dock row.", join_s=7)
hold("ssk", "Rest a moment over the dock row.", 4, join_s=3)
crane("ssk", "Rise over the arsenal for the wide look north to Ainoura.", 170, 8, join_s=4)

# --- Ainoura and Hirado ------------------------------------------------------
follow("ssk-to-nakazato", "Out over the bay, then north up the Ainoura coast to Nakazato.",
       "nakazato", [L["ssk"], offset(L["ssk"], 205, 450), [129.7050, 33.1500], L["nakazato"]],
       0.8, 110, 2.6, 1200,
       keys=[(L["ssk"], 164, opitch("ssk", 170)), ([129.7050, 33.1500], 260, 66),
             (L["nakazato"], 50, opitch("nakazato"))], join_s=5)
orbit("nakazato", "Nakazato Zosen at Ainoura: the smallest signature on the tour, a modest slipway yard.", join_s=7)
follow("nakazato-to-hirado", "The last cruise: north-west over the sea at 500 m, down to Hirado.",
       "hirado", [L["nakazato"], [129.6120, 33.2450], [129.5650, 33.3150], L["hirado"]],
       2.0, 185, 3.0, 3000,
       keys=[(L["nakazato"], 55, opitch("nakazato")), ([129.6120, 33.2450], 495, 70),
             ([129.5650, 33.3150], 285, 64), (L["hirado"], 80, opitch("hirado"))], join_s=6)
orbit("hirado", "Round Hirado Tekko at Tabira, low under its green hillside, the strait beyond.", join_s=7)
crane("hirado", "Rise for the closing wide: the yard, the strait and Hirado island.", 210, 8, join_s=4)
hold("hirado", "Hold the wide to the end.", 5, join_s=3)

plan = {
    "title": "Nagasaki shipyards: Fukahori to Hirado",
    "intent": ("Fifteen shipyards up the coast of Nagasaki prefecture in one tour of at most twenty minutes: "
               "an orbit at every yard, a signature move at the majors, and fast high legs between them — "
               "the speed is in the legs, the looking is in the yards."),
    "_note": ("Every yard's coordinates, crane heights and extents were verified against the dorayaki-nagasaki "
              "tileset on 2026-12-09 (see the tour inventory); no yard is absent or sparse in the data."),
    "subjects": subjects,
    "defaults": {"pitch_deg": 60, "max_ground_flow": 1.0, "clearance_m": 60, "max_bearing_rate_dps": 4},
    "lines": lines,
    "beats": beats,
}
out = pathlib.Path(__file__).with_name("plan.json")
out.write_text(json.dumps(plan, indent=2, ensure_ascii=False) + "\n")
print("plan.json written;", len(beats), "beats")
