# Radio department

A short tour over Akihabara (135 s, v4), flown along Chuo-dori: down from high over Suehirocho, a run 44 m up between the buildings with the gaze close to
level, a stop at Radio Kaikan, the radio buildings, the station and Manseibashi seen sideways as the camera passes, and a pull up and back. It is a benchmark of
michiyuki's range, not a re-enactment of any work: comfort limits are measured here, not kept. The data is Tokyo's 23-ward airborne point
cloud (2024, CC BY, processed by Dorayaki as the place `ueno-akiba`).

v4 (2026-12-08) answers a measured diagnosis of v3 (95.3 s): the dive peaked at 129.7 m/s against its stated 90, the pull up turned at
25.2 °/s, and the run's landmarks crowded into 50–55 s. The dive's `pace` is 3, not 4; the run stops at Radio Kaikan for an `orbit`;
the pull up is two flights, turning half-way each. What `check()` says now is below.

| File | What |
| --- | --- |
| `plan.json` | the director plan (written by `make-plan.py`) |
| `shots.json` | the shot script, compiled by `michiyuki compile` over the elevation model, with `_check` |
| `path.json` | Chuo-dori's center line, from GSI's optimized vector tiles (RdCL, 19.5 m or wider, chained south from its north end, to the Sudacho bend) |
| `make-plan.py` | builds `plan.json` from `path.json` |

Compile: `michiyuki compile plan.json -o shots.json --dem "https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y}" --dem-zoom 16 --dem-shift 2`.
Play: Dorayaki's viewer, `?fixture=ueno-akiba&shots=radio-department` (a copy of `shots.json` is `demo/shots/radio-department.json` there; add
`&path=1` for the rails).

## The tour

The tiles are at home at map zoom 17 to 18 (hfu, 2026-12-06), and the runs are to hit hard (44 m up, 12 m lower than v2). Zoom at the look-at point
along the runs is about 18.2, as in v3. The joints are smooth (`timing.join_s`): nothing stops between the beats.

| | Beat | Seconds |
| --- | --- | ---: |
| 1 | High over Suehirocho (170 m, pitch 60°), looking down the street | 3 |
| 2 | The dive into the street (to 44 m, pitch 80°), `eye` at `pace` 3 and `speed_mps` 90 | 17.5 |
| 3 | The run in along Chuo-dori at 44 m with the gaze 250 m ahead and close to level (pitch 80°), 20 m/s, 885 m of gaze, `join_s` 4; the gaze swinging to the station (window 150/350 m), the Radio Department Store, Radio Kaikan and Manseibashi's top (`landmarks`, `swing_s` 2.5), and the camera coming to rest beside the Kaikan | 52.5 |
| 4 | The stop: an `orbit` of Radio Kaikan, a quarter of the way round it at the run's own 44 m, `fill` 0.6 (range 56 m), from the street side (bearing 90°) sweeping to end looking south down the street, `pace` 4, `join_s` 8 | 8.5 |
| 5 | The run out over Manseibashi at 44 m, 20 m/s, no landmark (the camera passes 14 m from the bridge; a swing there whipped the pitch in testing), `join_s` 6 | 14.3 |
| 6 | Pull up half-way (to 140 m, pitch 65°, bearing 95°), `eye` at `pace` 1.5 and `speed_mps` 40, `join_s` 3 | 19.8 |
| 7 | Pull up and back (240 m, pitch 55°, bearing 8°, looking up the street), `eye` at `pace` 1.5 and `speed_mps` 40, `join_s` 5 | 19.4 |

The stop's word is `orbit`, from the recipes (`documents/recipes/orbit.md`): it is the word for a subject with volume, where a pass shows
one face only. Radio Kaikan is a tower (radius 25 m, top 64 m); the quarter orbit turns its street face toward its north face at the
run's own height, and ends looking south, the way the run out leaves.

## What `check()` says (2026-12-08; compiled over the Mapterhorn Japan Bridge elevation model, zoom 16, lowered 2 m)

| Shot | Top / mean speed m/s | Top acceleration m/s² | Top jerk m/s³ | Top bearing rate °/s | Top pitch rate °/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 hold | 0 / 0 | 0 | 0 | 0 | 0 |
| 2 dive | 97 / 33 | 22 | 333 | 0.1 | 3.4 |
| 3 run in | 20 / 17 | 8.3 | 83 | 8.9 | 4.2 |
| 4 orbit | 17 / 8 | 12.8 | 90 | 11.5 | 10.3 |
| 5 run out | 18 / 11 | 8.4 | 86 | 7.0 | 10.4 |
| 6 pull up | 27 / 9 | 5.5 | 79 | 12.6 | 2.3 |
| 7 pull up | 27 / 9 | 5.5 | 79 | 13.3 | 1.5 |

- Nothing is over the turning limit now (`check().turning` is empty): the fastest turn is the last pull up's 13.3 °/s, against the 15 °/s
  of the comfort limit. Before and after, v3 → v4: the dive's peak speed 129.7 → 97.3 m/s (1.44 → 1.08 times its stated 90) and its
  acceleration 39.0 → 22.0 m/s²; the pull up's turn 25.2 → 13.3 °/s; the run's turn 16.9 → 8.9 °/s and its pitch rate 13.4 → 4.2 °/s.
  The dive's 97 m/s and 22 m/s² are still over the eye's own limits (10 m/s, 2.5 m/s²), by design, reached through `pace` and `speed_mps`;
  what changed is that the overshoot over the stated speed is small.
- The landmark crowd is gone: the four looks are spread over the run in's 52 s, and the run ends at rest beside the Kaikan instead of
  swinging into Manseibashi. The station's look-at point is its Chuo-dori side, not its centre; the gaze comes within 97 m of that point
  (in v3 it came no closer than 121 m to the centre, which stands some 170 m east of the street).
- The joints: in v2 the run's start had an acceleration of 110 m/s² (jerk 2,181) and the joints were matched by hand (`joints.mjs`); with `join_s` the
  runs' top acceleration is 8.4 m/s² (jerk 86): the camera flies through the joints. The orbit's 12.8 m/s² is its two joints, in and out.
- Clearance over the ground (elevation model, 2 m lowered): no diagnostic. **Not checked: the data edge** (`notChecked`), **and buildings**:
  the camera flies along the road center line at 44 m, below some of the tops standing beside it (36 to 102 m measured in the splats along
  it); only the road's width keeps it from the walls. `follow` smooths its line over 200 m and cuts a corner by about 50 m, so the line keeps
  to the straight stretch (to the Sudacho bend, where it ends).
- Tile loading, two measurements. From the host of the data (z.yuiseki.net, one viewing): 81 tiles (103 MB) planned, the wait before
  playing hit its 30 s cap, 31 tiles still waiting at the 24 s mark (the oldest for 24 s), `cAny` 0.2 to 0.5 through the run. With
  the archive downloaded once (102 MB, 39 s from the host: 2.6 MB/s) and served locally at 2.6 MB/s: 80 tiles planned (44 MB by the size guess),
  12.5 s waited before playing, `cAny` under 0.99 for 0.3 s in all (0.999 mean), 55 tiles (35 MB) fetched; with `?live=1&cover=10`, 14.2 s waited
  and no hole at all. So the tour needs about 35 MB over a link that gives 2.6 MB/s, and the host answered worse than its own download speed in
  the first viewing (many small requests, or a slow hour); not repeated against it.

## What it showed about michiyuki

- Zoom 17 to 18 and a near-level gaze are what the tiles and the street ask for: from 56 m with the gaze 318 m ahead the street is a
  canyon that ends in the towers (frames: `/Volumes/dorayaki/data/radio-department/play-v2/` on aalto).
- A `follow` slows only for the bends of its own line, not for the swing of its gaze. Its landmarks turn the gaze, but the swing is smoothed
  (3 s by default, `swing_s`), so at 20 m/s it needs `swing_s` 1.5 to look at what lies at the side. The camera stands a lead (here 318 m)
  behind the point it looks at, so the line must run a lead past the last landmark for the camera to pass it.
- The joints between an `eye` and a `follow` were 1 to 7 m apart when written by hand (a jump a 0.1 s sampling reads as 100 to 700 m/s²), and
  every shot stops at its ends; `join_s` (0.3.0) blends them.
- Below about 30 m the splats are large patches and the buildings do not read; the run is at 44 m.
- The eye's limits are constants (`EYE_LIMITS`): going beyond them takes `pace` and `speed_mps`, which scales all four limits together.
- Not done: a recording with the path shown in the viewer (`&path=1` draws it; the earlier version's frames are in `play-path/`).
