# Radio department

A short tour over Akihabara (95 s), flown along Chuo-dori: down from high over Suehirocho, a run 44 m up between the buildings with the gaze close to
level, the radio buildings, the station and Manseibashi seen sideways as the camera passes, and a pull up and back. It is a benchmark of
michiyuki's range, not a re-enactment of any work: comfort limits are measured here, not kept. The data is Tokyo's 23-ward airborne point
cloud (2024, CC BY, processed by Dorayaki as the place `ueno-akiba`).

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

The tiles are at home at map zoom 17 to 18 (hfu, 2026-12-06), and the run is to hit hard (v3: 44 m up, 12 m lower than v2). Zoom at the look-at point,
from the compiled tour: 17.8 at the start, 18.2 along the run (up to 20 where the gaze closes on the station and Manseibashi), 17.5 at the end.
The joints are smooth (`timing.join_s`): nothing stops between the beats.

| | Beat | Seconds |
| --- | --- | ---: |
| 1 | High over Suehirocho (170 m, pitch 60°), looking down the street | 3 |
| 2 | The dive into the street (to 44 m, pitch 80°), `eye` at `pace` 4 and `speed_mps` 90 | 13 |
| 3 | The run along Chuo-dori at 44 m with the gaze 250 m ahead and close to level (pitch 80°), 20 m/s, 1,060 m, `join_s` 4; the gaze swinging to Radio Kaikan, the Radio Department Store, the station and Manseibashi (`landmarks`, `swing_s` 1.5) | 61 |
| 4 | Pull up and back (240 m, pitch 55°, turning round to look up the street), an `eye` flying from where the run comes to rest, `pace` 2, `join_s` 5 | 18 |

## What `check()` says (2026-12-06; the ground at a constant 3 m for these figures)

| Shot | Top / mean speed m/s | Top acceleration m/s² | Top jerk m/s³ | Top bearing rate °/s | Top pitch rate °/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 hold | 0 / 0 | 0 | 0 | 0 | 0 |
| 2 dive | 130 / 43 | 39 | 593 | 0.1 | 4.5 |
| 3 run | 20 / 17 | **8.4** | 84 | 16.9 | 13.4 |
| 4 pull up | 50 / 17 | 9.9 | 111 | **25.2** | 3.6 |

- Over the limits (`check().turning`): the run's gaze swings to the landmarks at up to 17 °/s and the pull-up turns at 25 °/s, against the 15 °/s of the
  comfort limit. The dive's 130 m/s and 39 m/s² are far over the eye's own limits (10 m/s, 2.5 m/s²), reached through `pace` and `speed_mps`.
- The joints: in v2 the run's start had an acceleration of 110 m/s² (jerk 2,181) and the joints were matched by hand (`joints.mjs`); with `join_s` the
  run's top acceleration is 8.4 m/s² (jerk 84): the camera flies through the joints.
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
