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
crosses. The loop's deck is modelled as a steady −4.5% grade between
those anchors.

That profile was then measured against the ground the viewer
actually draws — the surfels of the dorayaki-kawazu tileset (read
2026-12-09 with dorayaki's tile-tops tooling) — and the measurements
replace the model where they could be read (`SHEET` in
`make-plan.py`). At the loop's entry the model followed the elevation
API down the slope the viaduct crosses and ran up to 18 m under the
real deck; through the loop the real deck sits about 2 m over the
model, so the unmeasured points there carry the model plus 2 m. Where
the turns stack, the lower deck is in the upper one's shadow in the
point cloud and no sheet can be read. On the approaches, where the
road is on the ground, the surface the line carries is the higher of
the sheet and the terrain: the two readings of the same hillside
differ by metres, and the camera must clear both.

The follow's smoothing is 30 m. At 60 m the smoothed path cut the
north approach's bend onto the hillside inside it, and the check put
the camera up to 5 m under that slope; at 30 m it stays on the road.

The framing height is 2 m on the approaches and 4 m through the loop
(`framing_at`, points 15 to 53). The deck is not what crowds the
camera in the loop; the hillside is — the slope stands above the road
within a few metres on the uphill side, and at pitch 84 the sightline
runs into that face where the road bends into the hill. The extra
2 m is the room that face needs. The unmeasured points of the stacked
core also carry one more metre of surface than the model gives them,
as margin against the sheet's own ±1 m there.

## What the check says

358.0 s, 3 shots. Measured on the compiled script:

- against the tileset's sheet, at the 46 points it could be read: the
  camera is never under the deck — minimum 1.0 m over it (on the south
  approach; in the loop it rides at the framing's 4 m), median
  2.7 m.
- against the terrain the demo draws: in the loop the camera now
  keeps 5.7 to 6.0 m (it kept 1.2 to 1.7 m at 2 m framing). The
  thinnest margin left is 1.2 m, on the north approach, where the two
  elevation models disagree by metres; against the tileset's road
  there the camera keeps its 2 m.
- the follow's speed (0.25 s samples): 5 to 14 m/s, with no local
  dips — one planned profile, where the eye chain pulsed every few
  seconds.
- turning: one warning, peak 19.8 degrees per second in the loop,
  where the eye chain had 21 warnings peaking at 28.4. A car on this
  road (40 m radius at about 40 km/h) turns at about 16 degrees per
  second sustained.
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
