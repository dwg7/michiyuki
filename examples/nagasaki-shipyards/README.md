# Nagasaki shipyards: Fukahori to Hirado

Fifteen shipyards up the coast of Nagasaki prefecture in one tour:
from Fukahori, at the south end of Nagasaki harbor, to Tabira in
Hirado — about 100 km of coast in 19 minutes 47 seconds. Every yard
in the verified inventory gets real camera work: an orbit at each,
a signature move at the majors, and fast high legs between them.
The speed is in the legs; the looking is in the yards.

## The route

In coastal order: Fukuoka Zosen → Watanabe → Oshima's Koyagi plant
→ Shimabara Dock → Izutsu (one stop for the Tomachi pair) →
Nagasaki Zosen → Shinnaga (one stop for the Naminohira pair) →
Mitsubishi's main plant → Oshima's main yard → Okishin → Ito Tekko
→ Maehata → SSK → Nakazato → Hirado Tekko. Two long legs do the
distance: Nagasaki to Oshima down the west coast of the Nishisonogi
peninsula (40 km), and Nakazato to Hirado over the sea (23 km).
Both cruise at the plan's cap of 555 m/s (1,998 km/h); the Nagasaki
harbor hops stay under about 530 km/h and the Sasebo legs run up to
about 1,220 km/h, and the altitude comes with the speed — the legs
climb to 300–600 m, the yard work stays at 70–190 m.

## Files

- `make-plan.py` writes `plan.json`. Its subject points, crane
  heights and yard extents were verified against the
  dorayaki-nagasaki tileset on 2026-12-09; the maker's comments
  record how the joints are pose-matched and what the measurements
  taught.
- `plan.json` is the director plan: 32 beats — 13 orbits, 12 follows,
  4 cranes, 2 holds, and the Koyagi dock track.
- `shots.json` is the compiled shot script, packed. Compile it with:

```sh
node cli/michiyuki.mjs compile examples/nagasaki-shipyards/plan.json \
  -o examples/nagasaki-shipyards/shots.json --pack \
  --dem "https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y}" \
  --dem-zoom 13 --dem-shift 2
```

The DEM zoom is 13, the compromise the route asks for: a tile is
about 4.9 × 3.9 km and a pixel about 16 m, fine enough that the
ground envelopes at the yards — the Tomachi valley, the Naminohira
shore, Hirado's hillside — are read honestly, while the two cruise
legs, whose ground is mostly sea, do not fetch twice the tiles for
nothing.

## Why it is built this way

**Pose-matched joints.** A follow comes to rest with its camera one
lead (height × tan pitch) before its line's end; an orbit starts
with its camera one radius before its subject. So each orbit's start
bearing is the arriving follow's last heading, each follow leaves
along the orbit's end bearing, and the boundary keys take the pitch
whose lead is the orbit's radius at the height that puts the camera
at the orbit's altitude over the measured ground envelope. The radii
and envelope corrections in the maker are measured, not estimated:
the first pass estimated them and the joints showed it (bearing
swings to 175°, 51° per second).

**Two cautions.** A short exit segment is erased by a long smoothing
window — the Nakazato departure ignored its 400 m exit point and
started 175° off, so Nakazato's orbit turns 375° and the leg leaves
on its natural heading. And the lead may not change too fast along a
line, above all where smoothing cuts a corner: the short
Maehata-to-SSK hop splits its lead change over a mid key and is flown
slowly (below).

**Radii the terrain allows.** An orbit's camera flies its circle at
one height. At Mitsubishi, under Mt. Inasa, a circle of 912 m ran
79 m into the hillside; the plant is framed tight instead (fill 1.9,
radius 556 m, the subject overflowing the frame), and its orbit
turns 393° — the tour arrives from the south-east and leaves to the
north-west, and the long way round is cheaper than cutting across
its own joints. Koyagi and Oshima, with water on the hill side, keep
their wide circles (690 m and 868 m).

**Clusters.** Tomachi: the leg's line runs through Shimabara Dock's
berth, so the gaze crosses the yard as it passes, and Izutsu gets
the orbit. A landmark's gaze was tried first and would not let go
in time — the yards stand 380 m apart and the camera comes to rest
between them. Naminohira: Nagasaki Zosen and Shinnaga are one block
under one 86 m structure, so one orbit frames both, and the
departing leg rests its gaze on Shinnaga (a landmark) as it leaves.

## Compromises

- Shimabara Dock gets a framed pass, not an orbit (above).
- Mitsubishi's signature is the long orbit and a crane, not a
  waterline track along the Tategami strip: the strip is the shore
  the arrival and departure legs both use, and the orbit covers it
  from 165 m.
- On-site time at the majors: Koyagi 71.9 s (orbit + dock track),
  Mitsubishi 86.7 s (orbit + crane), Oshima 65.8 s, SSK 60.3 s
  (orbit + hold + crane), Hirado 61.8 s (a full-circle orbit +
  crane + hold). Oshima, SSK and Hirado sit a little under the
  70–80 s first sketch; the difference is the 20-minute cap.
- The Maehata-to-SSK hop (700 m between the yards, arrival and
  departure both running north-west) is flown at 20 m/s: the swing
  round the point is taken slowly, and its sampled bearing rate,
  15.0° per second, sits at the check's warning threshold without
  crossing it.

## Measured (2026-12-09)

Compiled against the Mapterhorn Japan Bridge DEM at zoom 13, shift
2 m. 32 shots, 1,187.4 s in all. `check()` reports no errors and no
warnings — no turning warning (the worst sampled bearing rate is
the 15.0° per second above), no clearance warning (the lowest
camera clearance is 24.5 m, on Okishin's orbit), no unknown ground;
the data edge is not checked. The packed script is 552,936 bytes.

| # | Shot | Seconds |
| --- | --- | ---: |
| 1 | Orbit: Fukuoka Zosen | 35.9 |
| 2 | Hop: Fukuoka → Watanabe | 18.2 |
| 3 | Orbit: Watanabe | 36.6 |
| 4 | Leg: Watanabe → Koyagi | 21.0 |
| 5 | Orbit: Koyagi plant | 43.4 |
| 6 | Track: the length of the building dock | 28.5 |
| 7 | Leg: Koyagi → Izutsu, through Shimabara Dock | 53.9 |
| 8 | Orbit: Izutsu | 39.4 |
| 9 | Hop: Izutsu → Naminohira | 19.0 |
| 10 | Orbit: Nagasaki Zosen and Shinnaga | 42.8 |
| 11 | Leg: Naminohira → Mitsubishi, gaze on Shinnaga | 20.5 |
| 12 | Orbit: Mitsubishi main plant, the long way round | 78.7 |
| 13 | Crane: over the plant | 8.0 |
| 14 | Cruise: Nagasaki → Oshima, 520 m | 103.3 |
| 15 | Orbit: Oshima main yard | 57.8 |
| 16 | Crane: over the yard | 8.0 |
| 17 | Leg: Oshima → Okishin, past the Hario towers | 68.3 |
| 18 | Orbit: Okishin | 43.5 |
| 19 | Leg: Okishin → Ito Tekko | 45.6 |
| 20 | Orbit: Ito Tekko | 30.1 |
| 21 | Leg: Ito Tekko → Maehata | 37.2 |
| 22 | Orbit: Maehata | 41.3 |
| 23 | Hop: Maehata → SSK, the swing round the point | 23.0 |
| 24 | Orbit: SSK | 48.3 |
| 25 | Hold: over the dock row | 4.0 |
| 26 | Crane: over the arsenal | 8.0 |
| 27 | Leg: SSK → Nakazato | 53.3 |
| 28 | Orbit: Nakazato | 41.9 |
| 29 | Cruise: Nakazato → Hirado, 500 m | 66.2 |
| 30 | Orbit: Hirado Tekko, one full circle | 48.8 |
| 31 | Crane: the closing wide | 8.0 |
| 32 | Hold: the wide to the end | 5.0 |
