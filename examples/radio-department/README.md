# Radio department

A short tour over Akihabara (77 s), flown along Chuo-dori: down from high over Suehirocho, between the buildings at 60 m, the radio
buildings seen sideways, and a pull up and back out over Manseibashi. It is a benchmark of michiyuki's range, not a re-enactment of any
work: comfort limits are measured here, not kept. The data is Tokyo's 23-ward airborne point cloud (2024, CC BY, processed by Dorayaki as
the place `ueno-akiba`).

| File | What |
| --- | --- |
| `plan.json` | the director plan (written by `make-plan.py`) |
| `shots.json` | the shot script, compiled by `michiyuki compile` over the elevation model, with `_check` |
| `path.json` | Chuo-dori's center line, from GSI's optimized vector tiles (RdCL, 19.5 m or wider, chained south from its north end) |
| `make-plan.py` | builds `plan.json` from `path.json` |

Compile: `michiyuki compile plan.json -o shots.json --dem "https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y}" --dem-zoom 16 --dem-shift 2`.
Play: Dorayaki's viewer, `?fixture=ueno-akiba&shots=radio-department` (a copy of `shots.json` is `demo/shots/radio-department.json` there).

## The tour

| | Beat | Seconds |
| --- | --- | ---: |
| 1 | High over Suehirocho (420 m), looking down the street | 3 |
| 2 | The dive into the street (to 60 m), `eye` at `pace` 4 and `speed_mps` 90 | 15 |
| 3 | The run along Chuo-dori at 60 m, 24 m/s, the gaze turning to the two radio buildings (`landmarks`) | 37 |
| 4 | The run's rest pose (a joint for the beat after) | 0.5 |
| 5 | Pull up and back (360 m, turning round to look up the street), `pace` 2 | 21 |

## What `check()` says (2026-12-06; the ground at a constant 3 m for these figures)

| Shot | Top / mean speed m/s | Top acceleration m/s² | Top jerk m/s³ | Top bearing rate °/s | Top pitch rate °/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 hold | 0 / 0 | 0 | 0 | 0 | 0 |
| 2 dive | 148 / 49 | 39 | 594 | 0 | 2.4 |
| 3 run | 24 / 18 | 125 | 2,334 | 12.5 | 2.3 |
| 4 joint | 11 / 2 | 106 | 2,101 | 3.4 | 0.7 |
| 5 pull up | 53 / 18 | 10 | 119 | **25.2** | 2.2 |

- Over the limits (`check().turning`): shot 5 turns at 25 °/s against the 15 °/s of the comfort limit. The dive's 148 m/s and 39 m/s² are far
  over the eye's own limits (10 m/s, 2.5 m/s²), reached through `pace` and `speed_mps`.
- The large accelerations of shots 3 and 4 are at the joints: the camera of one beat and the pose the next one starts from differ by a metre
  or two, which a 0.1 s sampling reads as a jump. Not a flight acceleration.
- Clearance over the ground (elevation model, 2 m lowered): no diagnostic. **Not checked: the data edge** (`notChecked`), **and buildings**:
  the camera flies along the road center line, whose building tops (36 to 102 m measured in the splats along it) stand beside it; the run's
  60 m is below some of them, so only the road's width keeps the camera from the walls. `follow` smooths its line over 200 m and cuts a
  corner by about 50 m, so this tour keeps to the straight stretch.
- Tile loading (Dorayaki's viewer, headless, the pmtiles from z.yuiseki.net): 72 tiles (88 MB) planned, 8.9 s waited before playing,
  `cAny` and `cTarget` 1 at the 17 times sampled. One viewing; not measured on a slow link.

## What it showed about michiyuki

- A `follow` slows only for the bends of its own line, not for the swing of its gaze (see the CHANGELOG, 0.2.1): its landmarks turn the
  gaze by 20 degrees or so at 24 m/s, not to the sideways pan hoped for; a real sideways look wants an `eye` beat on the spot.
- Below about 30 m the splats are large patches and the buildings do not read; the run is at 60 m for that reason.
- The eye's limits are constants (`EYE_LIMITS`): going beyond them takes `pace` and `speed_mps`, which scales all four limits together.
- Not done: a recording with the path shown (the rails are in michiyuki 0.2, not in Dorayaki's viewer yet).
