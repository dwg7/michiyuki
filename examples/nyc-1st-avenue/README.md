# 1st Avenue, New York: a drive north at a driver's height

North up 1st Avenue through Midtown East, from Murray Hill past the United
Nations, in 3 minutes 41 seconds. The camera rides the road at 3 m, looking
along it (pitch 84, nearly level), at about 13 m/s. It opens from above the
south end, drops onto the road and drives.

The tour plays on the dorayaki-nyc-midtown tileset: nine tiles of the city's
2017 airborne lidar around Midtown East, colored from 2018 aerial photographs.
Walls are thinly sampled and the road and cars are coarse discs, so at this
height the picture is rough; the avenue's perspective and the towers at its
end are there.

## The road and its heights

`path.json` is OpenStreetMap's surface road: the northbound ways named
1st Avenue (no tunnel ways), the shortest chain from the southmost to the
northmost node, 2.9 km. `make-plan.py` cuts it to where the tileset has
splats (about 40.7364 N to 40.7566 N, 2.5 km) and gives every 10 m point the
height of the tileset's terrain, which is the road's: along the road the
terrain (DTM, zoom 14, bilinear) equals the lowest splat heights within 0.1 m
(measured on 287 samples, 2026-12-15).

**The tunnel is not driven.** 1st Avenue has a tunnel under the United Nations
(OSM layer -1, 42nd to 48th Street). The lidar holds its roof, not its
interior, and the terrain has no tunnel, so a camera in it would be 5 to 7 m
under the ground, and nothing there is drawn. The surface road runs over the
tunnel at the roof's level (11 to 12.5 m), and that is the road the tour
drives.

**3 m, over the cars.** In the point cloud cars stand 0.5 to 2 m over the road
(vans to 2.5 m): of the splats within 5 m of the centre line, 450 lie at 1.0 to
1.5 m, 270 at 1.5 to 2.0 m, 60 at 2.0 to 2.5 m. At 2 m the camera rode inside
roofs; at 3 m it skims over them. Trees and some trucks stand higher.

**Speed.** A follow's speed is limited by ground flow (speed over height), and
at 3 m the default limit floors it at 5 m/s. The plan sets
`max_ground_flow` to 6.5, so the follow runs at 13 m/s at most; it is a
driver's speed on an avenue.

**Joints.** The follow's camera stands one lead (height × tan pitch, 29 m)
behind its first gaze point, so the eye before it lands there. The follow's
smoothing is 40 m: the OSM line has small kinks (the sharpest turns 16° over
5 m), and the bearing then stays under 4.4° per second.

## Files

| file | what it is |
| --- | --- |
| `plan.json` | the director plan: an eye above the south end, an eye down onto the road, one follow along the road; the line carries the heights |
| `shots.json` | the compiled shot script (3 shots, 220.9 s, 19 KB), unpacked |
| `path.json` | the road as chained from OpenStreetMap |
| `make-plan.py` | builds `plan.json` from `path.json` and the DTM (Pillow) |

```sh
python3 examples/nyc-1st-avenue/make-plan.py <dtm dir>
node cli/michiyuki.mjs compile examples/nyc-1st-avenue/plan.json \
  -o examples/nyc-1st-avenue/shots.json \
  --dem "<dtm dir>/{z}/{x}/{y}.png" --dem-zoom 14 --dem-shift 2
```

`<dtm dir>` holds the Terrarium PNG tiles (zoom up to 14) of the
dorayaki-nyc-midtown terrain: the tiles of
`https://data.source.coop/smartmaps/foil4gr1/dorayaki/dorayaki-nyc-midtown-dtm.pmtiles`,
extracted to files.

## Measured (2026-12-15)

Compiled against that terrain at zoom 14, shift 2 m. The compiler reports no
errors and two clearance warnings (the camera 4.6 to 4.9 m over the terrain,
under the demo's 15 m, by design; a script with an `eye` shot makes the demo
skip that clearance, as the Kawazu tour does). Not checked: the data edge, and
19 elevation tiles far from the route, read as unknown.

Dorayaki's tour linter (the tileset as z/x/y files, the same terrain, a
1280 × 800 viewport): 0 errors, the same two warnings, no ground unknown, no
frame looking at land without data, at least 83 % of each frame's land on
data (100 % while driving). The flight: no cuts, mean speed 12.6 m/s, the
acceleration at most 14.4 m/s², the bearing at most 4.3° per second. The
tour wants 114 tiles, 83 MB; at 8 MB/s it needs 2.2 s of waiting before it
plays.

## Credit

The road line is © OpenStreetMap contributors, ODbL
(https://www.openstreetmap.org/copyright). The terrain and the splats are the
dorayaki-nyc-midtown tileset's: the 2017 NYC Topobathymetric LiDAR, City of New
York; colors from the New York State Orthoimagery Program, spring 2018.
