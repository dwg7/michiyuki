# Changes

## Unreleased

A timed follow holds a stop to the end of its hold, and names a hold it cannot keep.

**What changes for existing users.** Scripts already compiled play as before. A plan compiled again moves differently if it has a follow
with `stops` passed on a side: the bearing changes, the eye's path and the duration do not. Such a plan can also get a warning from
`compileTour` that it did not get.

- The capped turn of the gaze started early, so before a big turn the gaze could leave a stop well before its `hold_s` ended, with no
  warning (issue #90). While a stop gone round is held, half a second at each end aside, the gaze now stays within 5 degrees of it; the
  turn away begins half a second before the hold ends at the earliest. In the issue's case (north 60 km, 150 degrees right, a stop held
  6 s before the corner) the gaze was 22.4 degrees off the stop in that window; now 5.0. Of the motion check's cases, `timed-follow`
  and `nemuro-wakkanai` move differently from 0.9.4 (3.989 degrees at most, the eye's path unchanged); `hold` is new, for this case.
- A hold that still cannot be kept that well is named, with the seconds the gaze was more than 5 degrees off the stop. A late arrival
  is hurried from the start of the hold, and a long swing is started sooner for it too.
- `examples/plans/nemuro-wakkanai.json`: a timed follow along the coast from Nemuro to Wakkanai in 40 s, as dwg7/tobe flies it. The demo
  site compiles it in the page.

## 0.9.4

A timed follow looks at its stops on a long line too, and tells two stops at one subject apart.

**What changes for existing users.** Scripts already compiled play as before. A plan compiled again moves differently if it has a follow
with `stops`: the bearing and the pitch change, the eye's path and the duration do not.

- The gaze was measured on a plane with one scale to the east for the whole line, and was off its stops away from the latitude of the line's
  middle point (issue #87). It is now measured at the latitude of the camera. On a straight line from 31.5 to 45.4 degrees north the
  bearing was up to 2.6 degrees off a stop during its hold and the pitch 1.6 (4.9 and 3.0 with the line's points bunched in the south);
  now 0.5 and 0.2.
- The longer the line is from south to north, the larger the change: up to 0.65 degrees on tobe's flight from Nemuro to Wakkanai
  (coarsened). The check's cases `timed-follow` and `arrival` differ from 0.9.3 by 0.26 and 0.06 degrees at most, all along.

A plan with a follow with `stops` in which one subject is a stop twice can also get other warnings from `compileTour`:

- When one of the two is dropped, the one that is kept is now checked for being in the frame. It was taken for dropped too.
- A stop that is not passed on the side it asks for is named with its own side. It was named with that of the first stop at its subject.

## 0.9.3

A timed follow says which stops it hardly shows.

**What changes for existing users.** The camera moves as before. A plan with a follow with `stops` can now get a warning from
`compileTour` that it did not get: a looked-at stop (not `gaze: "ahead"`, not dropped) that is in the frame of the given viewport for
less than its `hold_s`, or 4 s if it is held longer, on end is named with the seconds it got (issue #73). "In the frame" is -0.75 to
0.75 across and -0.76 to 0.60 up, as parts of half the frame.

## 0.9.2

A stop gone round in a timed follow is turned to sooner when the gaze would be late for it.

**What changes for existing users.** Scripts already compiled play as before. A plan compiled again moves differently only if it has a
follow with `stops` and a stop passed on a side whose hold began with the gaze more than 10 degrees off.

- Where the gaze has far to swing just before such a stop, the capped turn could not keep up and much of the hold was off a narrow frame
  (issue #73: Abashiri from Nemuro, 3.0 s in a 375x812 frame, now 6.3 s). The swing starts up to 3 s sooner, only when that is enough to
  be there in time. The turn is no faster than before. A neighbouring stop can lose a little of its tail (0.1 s there).

## 0.9.1

A timed follow that ends on a stop is on its goal there.

**What changes for existing users.** Scripts already compiled play as before. A plan compiled again moves differently if it has a follow
with `stops` and a stop is held to the end of the flight, or if a looked-at stop was passed near before its hold. Nothing is taken away.

- A goal that the line went by while the camera was still high was let go of before it was held, and the flight ended looking elsewhere.
  The gaze now leaves a stop only from its hold on (issue #73).
- For a stop held to the end of the flight the gaze comes a second sooner, so that it is on the goal for the whole arrival. An arrival
  off to the side is looked at earlier: up to 8 degrees of heading different, over the last 10 s, for a goal 3 km beside the end of a
  straight 82 km line. A goal on the line or close beside it is flown as before.
- The check's case `arrival` (`test/motion/arrival.plan.json`, new) differs from 0.9.0 by 53 degrees between 19.6 s and the end: it is the
  lost goal, seen again.

## 0.9.0

Calmer flights: past the stops of a timed follow, and where a travel takes over from an orbit.

**What changes for existing users.** Scripts already compiled play as before. A plan compiled again moves differently if it has a follow
with `stops`, or a travel that starts off the subject of the orbit before it. Nothing is taken away; `gaze` on a stop is new.

- A stop of a timed follow can keep the gaze along the line: `gaze: "ahead"`. The camera comes down and slows there for its `hold_s`
  and does not turn to it (issue #73).
- A follow with `stops` turns less. A stop on the line, or close beside it, is held on the way to it and let go of as the camera comes over
  it; it was followed down under the camera and out behind. The way round a stop (`pass`) is flown at half the speed where the seconds
  allow. The gaze turns 44 degrees a second at most (it was 56).
- Largest turn in a second, and seconds turning faster than 45 degrees a second, over flat ground (the cases of issue #73, `gaze` left
  out): a stop on a straight line 55 degrees and 1.4 s, now 0 and 0; 200 m beside it 56 and 3.1, now 4 and 0; a railway with three stations
  56 and 7.9, now 12 and 0; a cape and a town gone round 55 and 5.5, now 44 and 0. On the coast from Nemuro to Wakkanai the three sights
  stay in the frame 4.1 s or more in portrait (4.0 before), and the flow between stops is less even there: a spread of 0.24
  (0.09 before), 3.4 heights a second at its fastest (2.6 before).
- A travel no longer snaps where it takes over from the orbit before it. The player rounds the corner at that orbit's subject, which could
  start the gaze off it, by degrees of pitch when the route climbs or falls steeply. Where a compiled travel starts off, the compiler now
  writes a `join_s` on it, long enough to turn the pitch gently (2 s or more); a `join_s` in the plan is kept.
- This changes compiled output only at such joints. Of the example plans two change, for the seconds of the join alone and with the same
  duration: the fly-over recipe (2.5 degrees at 13.8 s, a join of 3.8 s) and Unzen (3.7 degrees at 233 s, 5.7 s).

## 0.8.0

Long, timed flights built in the page, and a check that says what it leaves out.

**What changes for existing users.** Scripts and plans give the same camera as in 0.7.0 (28 of the examples compared every 0.1 s). Three
things read or play differently: what `check()` counts as a cut (and `flight.cuts`, whose entries are now `{ t, shot, jump, turn }`),
`flightStats` without a `cutSpeed`, and playback after a pause in frames.

- `michiyuki/maplibre`: two parts for a tour built in the page. `coarseGround(line, { tiles })` fetches a few coarse elevation tiles along a
  line (15 at most) and answers heights from them, null where a tile was not had; give its `ground` to `compileTour` and to `playShots`
  or `attachTour` (`groundAt`). `tourTiles(map, tour)` lists the tiles the tour needs, each with the second it is first needed, chosen as
  MapLibre chooses them, the terrain's parents included.
- A follow can be given its seconds: with `stops` (a new field: `subject`, `hold_s`, `height_m`, `pass`, `radius_m`, `priority`) it takes
  `timing.duration_s`, goes low and slow round each stop without standing still, and high and fast between them at an even rate over the
  ground. `pass: "sea"` goes round a cape off its tip, `"land"` behind a town. Stops the seconds do not hold are dropped, the lowest
  `priority` first, and named in a warning. It compiles to a `poses` shot, and its report has `stops` (seconds held) and `top_m`. A follow
  without `stops` is as it was.
- `fov_deg`, the vertical field of view in degrees, for `compileTour` (`viewport.fov_deg`), `playShots`, `attachTour` (`play.fov_deg`),
  the linter and `michiyuki compile --fov`. The player sets it on the map with the first frame and leaves it there. A script's camera
  stands where it did, in a wider or narrower frame (its `zoom` and a track's `frame_place` are read at MapLibre's default, 36.87); a
  plan's `fill` is of the frame at that angle, so the camera stands nearer or farther. Left out, nothing changes.
- A new shot, `poses`: `{ "type": "poses", "step_s": 0.05, "eyes": [[lng, lat, alt, bearing, pitch], ...] }`, for a camera path computed
  elsewhere. At each step the camera is that eye; between steps it follows a curve through them, within 1 m of the straight line
  (`POSES_CURVE_M`). `packShotScript` packs its eyes. For a 40 s flight at 800 poses: 34,922 bytes of JSON and 20,027 packed, against
  94,082 as one `eye` shot each. A script with it needs this version: an older reader refuses the shot type.
- `playShots` moves a tour on by 0.25 s of wall-clock time per frame at most (`MAX_FRAME_S`), times the rate. Coming back to a hidden
  page no longer jumps ahead by the time away (a 30 s absence moved the tour 30 s in one frame); it goes on from where it was. At 4
  frames a second or more nothing changes; a slower frame clock, a host's own included, now plays slower than real time.
- `check()` no longer takes fast motion for cuts. A cut is now a jump at a joint of the script (the camera more than 1 m or 0.5 degrees
  from where the shot before left it, with no `join_s` over it); within a shot nothing is left out, however fast. Before, any step over
  2,000 m/s was dropped from the numbers without saying so: a flight at 14 km/s reported a top speed of 0.
- Every cut is listed in `diagnostics` (`check: "cut"`, a warning) and in `flight.cuts` (now with `shot` and `turn`).
- `flightStats(samples)` judges nothing by speed unless given a `cutSpeed`; `CUT_JUMP_M` and `CUT_TURN_DEG` are exported.
- This changes the report, not the camera. In the examples, three joints under 2,000 m/s now show as cuts:
  New Chitose to Haneda at 4 s (49 m; its largest acceleration reads 62 m/s² where it read 4,937), the fly-over recipe at 13.8 s (the
  pitch snaps 2.5 degrees; largest pitch rate 4.2 deg/s where it read 25.2) and a recompiled Unzen plan at 233 s (3.7 degrees; 7.4
  where it read 37.5). The other examples report as before.

## 0.7.0

Street corners, U-turns, and limits in one place.

- `motion.window_m` (default 25, issue #63): the metres either way over which a track's direction is smoothed, for the planned speed and
  for the camera's side and tangent. With the default a right angle of a few metres reads as spread over some 50 m and is barely slowed
  (7 m/s at 2 m/s² in the issue's case); `window_m: 3` slows it for its own radius.
- `motion.gaze_dps`: the largest turn of the gaze, degrees per second; the track slows where the gaze would turn faster. A compiled
  follow now writes it (15 at pace 1), so **recompiling a plan makes its follows slower at close bends and U-turns**. Scripts without
  the key play as before.
- Between the planned samples the speed now changes evenly (it was constant for each 2 m step, so slow starts and stops came in
  steps). Seconds and places at the samples are unchanged; in between, a track's camera moves by up to about a step's length
  differently, without any change of its script. The acceleration peaks of the example follows fall (Muroran 20 to 7 m/s²).
- `check(limits)` also judges speed, acceleration and jerk when `maxSpeedMps`, `maxAccelMps2` or `maxJerkMps3` is given (`over` in the
  result). None has a default: a fast tour is often meant.
- The player warns (`onWarning`, default `console.warn`; in the adapter, `tour.warnings`) when a tour needs more zoom than the map's
  `maxZoom`. A street-level camera needs about 24; MapLibre's default is 22.
- The comfort limits are in `src/limits.ts`; `TRACK_LIMITS` (what compiled tracks are written with) is exported.
- A compiled plan's `_note` names `director-plan.ts of michiyuki` (it named a folder that is gone).

## 0.6.0 (2026-12-11)

One arc length for a follow's keys and its sampling, and a caption for a beat.

- A plan beat may carry `caption`, a line of text; it is copied to the `caption` of each shot the beat makes, and the script
  reader keeps it, so the host gets it from `onShot(index, shot)`. The player draws nothing: showing the line (and fading it) is
  the host's. A shot without a caption means "no caption now". Both schemas and the schema test's key tables are updated.

- A follow's framing keys were placed by summing each leg of its line in that leg's own local frame, while the line
  was sampled in its first point's frame. Over a long line spanning degrees of latitude the two measures disagree —
  about 6.7 km at the far end of the 930 km New Chitose to Haneda line, which is what once put that tour's landing
  key past the runway; the plan carried a correction for it. Keys and sampling now share geodesic arc length (the
  sphere the local frame already uses): a key at distance d sits at the point whose geodesic arc length from the
  line's start is d, and the sampler walks the line by that same arc length. The flight plan's correction is gone,
  and its keys name the points they belong to.
- This changes compiled output on long lines, so it is a breaking change for plan authors even though no field or
  format changed. Audited against the catalog's 18 tours: city-scale tours move by centimetres to a few metres
  (Nagasaki shipyards at most 5 m of path, 0.5 m of framing height); the flight tour, recompiled without its
  correction, keeps its touchdown about 400 m past the 34R threshold, its stop 1,384 m past it, and a glide of
  about 3.1 degrees. Published michiyuki-tours releases are unchanged; the flight tour needs a new release to
  carry the recompiled script.

## 0.5.0 (2026-12-10)

Continuous joints: a whole flight as one follow.

- The follow compiler no longer spreads a follow's samples into one call: a follow samples its line every 5 m,
  and over a long line (an 850 km flight has about 170,000 samples) `Math.max(...speeds)` and
  `Math.min(...clearance)` overflowed the call stack — which is why tours were written as segments of at most
  about 180 km. Both are loops now. The speed planner's first-index scans (`at`, `capAt` in `track-motion.ts`,
  `alongPath` in `shot-player.ts`) are binary searches over the sorted arc lengths (`segmentAt`): the same
  segments, found without walking the path for every sample — parsing the New Chitose to Haneda script took
  22.9 s, and takes 1.2 s, with the same shots to the same durations. No format change. See
  `documents/continuous-joins.md`.
- The New Chitose to Haneda tour is one follow on one line, with a framing key at every fix. As nine segments
  its shots stopped at every fix (every track's profile starts and ends at rest) and snapped direction at the
  corners each segment's smoothing could not see across (up to 83 degrees; at cruise the camera's standpoint
  jumped about 26 km). As one follow it takes 1,005.9 s against the segments' 1,449.7 s, passes every fix at
  403 to 1,090 m/s, and rests only on the runway and at touchdown. `check()` is as clean as before.

The tile line is a control of its own.

- `michiyuki/maplibre` exports `TileControl`, a tachometer for tiles: the bar and the count that were a line of the
  shot control, in a control that belongs to the map, not to a tour. Added with `map.addControl`, it counts the
  map's sources from its events and stays while tours come and go. A host that loads tiles itself, outside the
  map's sources, reports them through the control's `tiles(status)`; the two counts are added, and a host that
  wants only its own numbers passes `watch: false`.
- The shot control loses its tile line: `ShotControl.tiles()` and the `tiles` option of `attachTour` are gone.
  A page that relied on the line adds a `TileControl` to the map instead (the demo site and the examples do).
- `TileStatus` loses `capped` (detail held back by a budget). The idea came from one host's renderer, and nothing
  in either codebase ever reported it; `describeTiles` no longer speaks of it.

## 0.4.0 (2026-12-09)

Lines that carry their heights.

- A plan's line may give a height on every point (`[lng, lat, height]`, metres above sea level). A `follow` over
  such a line runs on the line's own surface — a bridge deck, a surveyed path — instead of the ground model's:
  the surface, the height envelope and the clearance are read from the line, the envelope runs only from the
  camera to its gaze, and the ground is not asked. Heights on some of a line's points only are a compile error.
  See `documents/line-heights.md`.

Packed shot scripts.

- A shot script can be written packed (`"packed": "delta1"` at the top): a track's per-point arrays — `path`,
  `speeds_mps`, `leads_m`, `drops_m`, `timing` — become integers on a stated quantum, the first whole, each after
  it the difference from the one before. `parseShotScript` unpacks before it reads, so every reader sees the
  same shots; `packShotScript` writes the packed form, and `michiyuki compile --pack` asks for it. The New
  Chitose to Haneda tour's script goes from 12,209,051 bytes to 5,274,516, and parses to the same path at every
  point. See `documents/packed-shot-scripts.md`.

Follow smoothing, and the radio department tour at v4.

- A `follow` can say how widely the compiler smooths its line: `motion.smooth_m`, the width in metres of the box means laid on the line
  (and on the framing's leads and heights along it). A mapped centre line has a kink at every vertex; a wider smoothing cuts its corners
  further and turns the camera more gently. Left out, it is 200 m, what every follow has had: the compiled shots are unchanged.
- The radio department tour is v4 (135 s), from a measured diagnosis of v3: the dive's `pace` is 3, so its peak speed is 1.08 times its
  stated 90 m/s (was 1.44); the run stops at Radio Kaikan for a quarter `orbit` and all four landmarks ride the run in; the pull up is
  two flights at `pace` 1.5, turning half-way each. Nothing in the tour is over the turning limit now; its README has the measured table.

## 0.3.0

Smooth joints, for the radio department tour.

- `join_s` on a shot (and `timing.join_s` on a plan beat): the joint with the shot before is made smooth over that many seconds, centred on the joint
  (at most half of each shot). Every shot starts and ends at rest, so a joint was a stop (or a jump when the poses did not meet); over the window the
  camera now follows one cubic Hermite curve from where the shot before is, with its speed there, to where the shot after will be, with its speed
  then: nothing stops, and a jump becomes a flight. The place, bearing, pitch and the distance's logarithm are blended (`joint-blend.ts`);
  `Timeline.joints` holds the windows, `sampleTimeline` applies them, so the player, the checks and the track all see them.
- An `eye` beat after a `follow` flies from where the follow comes to rest (same place, height, bearing and pitch), as after another eye.
- The radio department tour (95 s) uses both: its joint beats and the `joints.mjs` that matched poses are gone; the run is 44 m up (v2: 56 m).

## 0.2.2 (unreleased)

- A follow's landmarks are held while they go by (they share the shot's `pois_near_m` and `pois_far_m`, the first given; before, a landmark with its own
  reach was let go of soon behind the camera, and a sideways look barely began).
- `swing_s` of a follow (the shot's `pois_smooth_s`): how long the gaze takes to swing to a landmark and back, default 3 s. At 20 m/s a 3 s swing
  turns by about 50 degrees; 0.8 s turns to about 111 degrees toward a building that lies at 101 degrees (the radio department, at 50 degrees per second).

## 0.2.1 (2026-12-06)

For the radio department tour (Akihabara).

- A `follow` can look at landmarks on the way: `motion.landmarks: [{ subject, near_m?, far_m?, height_share? }]`. As the camera comes
  within `far_m` of a subject the gaze turns to it, looks straight at it within `near_m`, and comes back to the line (the shot's `pois`).
  Keep the speed low enough for the eye to follow the swing (a follow at 100 m/s turns its gaze by about 11 degrees only).
- `michiyuki/maplibre` also exports `TrackLayer`, `railsOf` and `watchTiles`, so a page that wires its own control can draw the rails
  and count tiles.

## 0.2.0 (unreleased)

For MapLibre GL JS users (issue #1).

- The path to be traveled and the one traveled, as the rails of a roller coaster under the camera's own track: a custom layer
  (`attachTour(map, { path: true })`, or the control's rail button). `tourTrack(timeline)` gives the track as places and heights.
- A tile line in the control, saying whether waiting will make the picture better: tiles on their way, tiles failed, detail held back
  (`ShotControl.tiles(status)`; the adapter counts the map's own tiles).
- `michiyuki/maplibre`: `attachTour(map, { url | tour })` loads, compiles or reads, adds the control and plays.
- `michiyuki compile`: a director plan into a shot script, over Terrarium elevation tiles (PNG, or lossless WebP by the optional `@jsquash/webp`), with the checks in `_check`.
- **Breaking:** `PlaybackState` no longer has `buffering`. A host gives its own state:
  `{ kind: "host", text, button?, progress?, lamp?, busy?, title? }`. `ShotControl` animates its stripes itself.
- The example page uses the adapter.
- Prepared, not used: the package is named `@dwg7/michiyuki` (still `private`), `ci.yml`, `publish.yml` (trusted publishing on a tag) and `documents/release.md`. The npm organization `dwg7` does not exist yet.
- `ShotControl` shows signs (play, stop, again, pause) instead of words, and only the time while a tour is in play.
- `examples/path.html`: a tour's camera track and look-at track on a flat map, with a time slider; it opens a script or a plan file.

## 0.1.0 (2026-12-05)

The camera of dwg7/dorayaki (`camera/` at 70a9a27) as its own package, with its history. The code is unchanged but for one comment.
Compiled shot scripts still name `camera/director-plan.ts` in their `_note`, so that plans compile to the same bytes as before.
