# Kawazu loop bridge: a driver's run down Route 414

The Kawazu-Nanadaru loop bridge (the Nanadaru viaduct) on Route 414 in
Kawazu, Shizuoka: a double loop, 1,064 m long and 45 m of fall, that
winds the road twice round a circle 80 m across. The tour opens with
the whole spiral from across the river, flies down to the road, then
drives it at road level: one follow at about 2 m over the deck,
looking along the road (pitch 84, nearly level), in over the
Amagi-side approach, twice round, and out along the valley to the
Kawazu side.

Road level is the point. The vegetation beside the road comes in at
about 4 m over the surface, so from higher up the camera looks at the
tops of trees; the first version of this tour flew the descent at
110 m over the ground, and the fix, directed by the owner on
2026-12-09 after watching it, was to put the camera on the road.

The descent was a chain of 64 eye beats in the version before this
one, because a follow's height was over the ground envelope under its
line, and here the envelope is the hillside, not the road. The chain
flew, but in pulses: each eye eased in and out, so the speed surged
and settled about every six seconds. A line can now carry its own
heights, and a follow over such a line runs on the line's surface —
so the descent is one follow, its speed planned along the whole run,
and the pulses are gone (measured below).

## Files

| file | what it is |
| --- | --- |
| `plan.json` | the director plan: one establishing eye, one eye down to the road, then one follow down it; the line carries the deck's heights |
| `shots.json` | the compiled shot script (Mapterhorn Japan Bridge, zoom 16, shift 2) |
| `path.json` | the road's line as chained from OpenStreetMap, the source the plan's line is sampled from |
| `make-plan.py` | builds `plan.json` from `path.json`; the deck profile and the sources are in its docstring |

Compile:

```
node cli/michiyuki.mjs compile examples/kawazu-loop/plan.json -o examples/kawazu-loop/shots.json \
  --dem https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y} --dem-zoom 16 --dem-shift 2
```

## The line, and the deck it carries

The line is OpenStreetMap's: the ways of route relation 8824623
(Route 414) chained in relation order and read backwards, so the tour
runs downhill. The road graph alone cannot be chained through the
loop (the two turns share junctions; shortest and straightest chains
both leave the spiral): the relation chain winds 860 degrees around
the loop's centre, the graph chains about 220.

The heights on the line are the deck's profile, because the elevation
model is bare earth and cannot see a viaduct. The Geospatial
Information Authority of Japan elevation API values along the line
descend smoothly on the two approaches, where the road is on the
ground (277.5 m down to 223 m; 174 m down to 159 m), and oscillate by
about ±15 m through the loop, where they read the slope the viaduct
crosses. A first model took the loop's deck as a steady −4.5% grade
between those anchors.

That profile was then measured against the ground the viewer
actually draws — the surfels of the dorayaki-kawazu tileset (read
2026-12-09 with dorayaki's tile-tops tooling) — and the measurements
replace the model where they could be read (`SHEET` in
`make-plan.py`). At the loop's entry the model followed the elevation
API down the slope the viaduct crosses and ran up to 18 m under the
real deck. On the approaches, where the road is on the ground, the
surface the line carries is the higher of the sheet and the terrain:
the two readings of the same hillside differ by metres, and the
camera must clear both.

Inside the loop the turns stack, and the first sheet picks there
could not be trusted: within a few metres of a point the point cloud
holds both decks and the slope between them, and the picks zigzagged
— a −49% plunge at the loop's entry, then grades of +13, −25, +12,
−25, +13, +31 and −43% across the second turn — where the real deck
descends monotonically. For one version those points (18 to 35 and
37) carried a model instead: the deck as a constant-grade spiral,
its height linear in the winding angle between two anchors the
measurements support — 242 m at point 17 and 207 m at point 39.

The core was then re-measured (2026-12-09). The tileset is MMS, not
airborne: it holds the lower deck as well as the upper, so the deck
can be read there after all — the zigzag was a failure of the
reading (a dominant-bin pick taking the other tier, or the slope),
not missing data. The re-measurement reads the flat band of splat
heights at each point and selects it two independent ways — a
ribbon walk from the anchors (241.2 m at point 17, 207 m at point
39, 183.9 m at point 48) and a global pass minimising grade
roughness — which agree within 0.75 m at every point, and reproduce
the tail's sheets within 0.4 m. Points 14 to 38 now carry those
readings. Against them the winding model's surface ran 3.3 to
7.0 m over the real deck through the entry and the first turn
(points 18 to 28, worst at point 22), 1.3 to 2.0 m over at points
29 to 32, matched within 0.7 m at points 33 to 36, and sat 1.3 m
under at point 37: the model spread the anchors' 35 m of fall
evenly over the angle, where the real deck falls steeply at the
entry (about −9 to −10% over points 17 to 20) and eases through
the middle (about −1 to −5%). The one reading that rises, point 29
(221.0 m against point 28's 220.4 m), has the two bands overlapping
within their ~1 m spread; the surface takes it flat at 220.4 m.

Point 39's own first reading (195.5 m) was the elevation-API model
plus 3 m, but the API there reads the bare earth of the gully under
the viaduct's tail; the tileset holds one flat sheet at 207 m, and
the tail's sheets read the same way (the dominant flat sheet within
2.5 m) descend smoothly — 207, 204, 202.5, 199, 197, 194, 191.5,
189.5, 186 — to meet the exit sequence at point 48. With the anchor
at 195.5 m the modelled core ran about 10 m under the terrain at
points 36 to 38 and the compile's check failed; at 207 m it passes
within about a metre of the lowest sheet there.

The follow's smoothing is 30 m. At 60 m the smoothed path cut the
north approach's bend onto the hillside inside it, and the check put
the camera up to 5 m under that slope; at 30 m it stays on the road.

The framing height is 2 m throughout. For one version it was 4 m
through the loop (`framing_at`, points 15 to 53): the lift was added
while the surface the line carries was still wrong in the core and
the tail, and it bought the camera room against a deck the plan did
not yet have right. With the surface since made faithful to the
measurements, the owner watched the tour (2026-12-09) and reported
the camera riding too high inside the loop — the lift had been
compensating for the old surface — so the framing follows the deck
again, at 2 m from end to end.

## What the check says

384.7 s, 3 shots. Measured on the compiled script:

- against the measured sheet (the camera sampled every 0.25 s, each
  position assigned to the line point it passes): over the surface
  the line carries, through points 15 to 53, the camera keeps 0.3 m
  or more, and through the stacked core (points 18 to 38) — now the
  re-measured deck itself, where the previous plan's surface was a
  model that ran up to 7.0 m over it — it keeps 0.6 m or more. The
  minimum overall is 0.1 m over the sheet, on the south approach —
  the same measurement on the previous plan gives the same 0.1 m;
  the figure is the lead geometry on a steep grade, the camera's
  height being set from the road ahead. Against the tail's sheets
  (points 39 to 47) the camera keeps 0.3 m or more. No sample goes
  under the measured sheet.
- against the terrain the demo draws: in the loop the camera keeps
  4.2 m (3.8 m on the previous plan). The thinnest margin left is
  1.2 m, on the north approach, where the two elevation models
  disagree by metres; against the tileset's road there the camera
  keeps its 2 m.
- the follow's speed (0.25 s samples): a steady 5 m/s through the
  loop, the planned floor. The previous plan's 358.0 s was shorter
  because its two cliff dives (peaks of 14 m/s) borrowed the time;
  with the deck's profile monotonic the run takes 384.7 s.
- turning: no warnings. The previous plan had one, peaking at 19.8
  degrees per second in the loop, where the eye chain had 21 warnings
  peaking at 28.4. A car on this road (40 m radius at about 40 km/h)
  turns at about 16 degrees per second sustained.
- clearance warnings of one note: the camera is under the demo's
  15 m clearance, where a clearance-aware player lowers the pitch
  while playing. That lowering is what road level tests against; the
  demo site's player does not apply it, so the tour plays at pitch 84
  as compiled.
- not checked: data-edge, as with the other tours here.

## Credit

The road line is © OpenStreetMap contributors, ODbL
(https://www.openstreetmap.org/copyright). Elevations are the
Geospatial Information Authority of Japan's, via its elevation API
and the Mapterhorn Japan Bridge terrain.
