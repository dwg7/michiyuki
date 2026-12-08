# Kawazu loop bridge: a driver's run down Route 414

The Kawazu-Nanadaru loop bridge (the Nanadaru viaduct) on Route 414 in
Kawazu, Shizuoka: a double loop, 1,064 m long and 45 m of fall, that
winds the road twice round a circle 80 m across. The tour opens with
the whole spiral from across the river, then drives the road at road
level: about 2 m over the deck, looking along the road (pitch 84,
nearly level), in over the Amagi-side approach, twice round, and out
along the valley to the Kawazu side.

Road level is the point of this version. The vegetation beside the
road comes in at about 4 m over the surface, so from higher up the
camera looks at the tops of trees; the first version of this tour flew
the descent at 110 m over the ground, and the fix, directed by the
owner on 2026-12-09 after watching it, was to put the camera on the
road. It replaces that version's single follow.

## Files

| file | what it is |
| --- | --- |
| `plan.json` | the director plan: one establishing eye, one eye down to the road, then a chain of eyes along the road, one every ~30 m |
| `shots.json` | the compiled shot script (Mapterhorn Japan Bridge, zoom 16, shift 2) |
| `path.json` | the road's line, the source the eye chain is sampled from |
| `make-plan.py` | builds `plan.json` from `path.json`; the deck model and the sources are in its docstring |

Compile:

```
node cli/michiyuki.mjs compile examples/kawazu-loop/plan.json -o examples/kawazu-loop/shots.json \
  --dem https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y} --dem-zoom 16 --dem-shift 2
```

## The line, and the deck under it

The line is OpenStreetMap's: the ways of route relation 8824623
(Route 414) chained in relation order and read backwards, so the tour
runs downhill. The road graph alone cannot be chained through the
loop (the two turns share junctions; shortest and straightest chains
both leave the spiral): the relation chain winds 860 degrees around
the loop's centre, the graph chains about 220.

The eyes state their altitude outright (`alt_m`), which is what makes
road level possible: a follow's height is over the ground envelope
under its line, and here the envelope is the hillside, not the road.
The deck's profile is modelled, because the elevation model is bare
earth. The Geospatial Information Authority of Japan elevation API
values along the line descend smoothly on the two approaches, where
the road is on the ground (277.5 m down to 223 m; 174 m down to
159 m), and oscillate by about ±15 m through the loop, where they read
the slope the viaduct crosses. The loop's deck is a steady −4.5% grade
between those anchors. Each eye stands at the higher of the deck and
the terrain at its point, plus 2 m: where the road is in a cut the
terrain is the road, and where the terrain reads higher than the deck
the camera rides a few metres above the deck for a few beats.

The modelled profile was then measured against the ground the viewer
actually draws — the surfels of the dorayaki-kawazu tileset (read
2026-12-09 with dorayaki's tile-tops tooling) — and corrected where
the two disagreed. At the loop's entry the model followed the
elevation API down the slope the viaduct crosses and ran up to 18 m
under the real deck; through the loop the real deck sits about 2 m
over the model; on the south approach the model sat about 1 m under
the sheet in places. `make-plan.py` carries the measured sheet
(`SHEET`) and holds every eye it covers at least 1.2 m over it.
Where the turns stack, the lower deck is in the upper one's shadow
in the point cloud and no sheet can be read; those eyes keep the
modelled profile, and in the stacked core the sheet can only be read
to about ±1 m in any case.

## What the check says

406.4 s, 65 shots. Measured on the compiled script (0.25 s samples
over the same ground):

- height over the ground: minimum 1.3 m, median 4.5 m — on the road,
  as intended; the median is above 2 m because the viaduct stands
  over lower ground.
- turning: 21 warnings, peak 28.4 degrees per second, all in the
  loop. A car on this road (40 m radius at about 40 km/h) turns at
  about 16 degrees per second sustained; the peaks are the eye
  easing's, three times its mean, and the plan's pace (2) sets them.
- 55 warnings of one note: the camera is under the demo's 15 m
  clearance, where a clearance-aware player lowers the pitch while
  playing. That lowering is what road level tests against; the demo
  site's player does not apply it, so the tour plays at pitch 84 as
  compiled.
- not checked: data-edge, as with the other tours here.

## Credit

The road line is © OpenStreetMap contributors, ODbL
(https://www.openstreetmap.org/copyright). Elevations are the
Geospatial Information Authority of Japan's, via its elevation API
and the Mapterhorn Japan Bridge terrain.
