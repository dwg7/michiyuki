# Nagasaki shipyards: Fukahori to Sasebo

Thirteen shipyards up the coast of Nagasaki prefecture in one tour: from
Fukahori, at the south end of Nagasaki harbor, to the Tategami dock at
Sasebo, in 16 minutes 17 seconds. Every stop gets real camera work — an
orbit, a signature move at the majors, and fast legs between them. The speed
is in the legs; the looking is in the yards.

This is release 2026-12-12.1 in
[dwg7/michiyuki-tours](https://github.com/dwg7/michiyuki-tours)
([shot script](https://dwg7.unopengis.org/michiyuki-tours/tours/nagasaki-shipyards/2026-12-12.1/shots.json)).
The first version of this tour had two more yards, Nakazato and Hirado; they
were dropped because the data show no dock there.

## The route

In coastal order: Fukuoka Zosen → Watanabe → Oshima's Koyagi plant →
Shimabara Dock → Izutsu (one stop for the Tomachi pair) → Nagasaki Zosen →
Shinnaga (one stop for the Naminohira pair) → Mitsubishi's main plant →
Oshima's main yard → Okishin → Ito Tekko → Maehata → SSK.

One long leg does most of the distance: Nagasaki to Oshima's main yard, down
the west coast of the Nishisonogi peninsula. It cruises at the plan's cap of
555 m/s (1,998 km/h) and climbs to about 510 m. The hops in Nagasaki harbor
stay under 500 km/h, the orbits fly at 60–170 m, and the legs around Sasebo
run at 500–1,200 km/h.

## Files

- `make-plan.py` writes `plan.json`. Its subject points, crane heights and
  yard extents were measured on the dorayaki-nagasaki tileset; the comments
  record how the joints are pose-matched and what the measurements taught.
- `plan.json` is the director plan: 27 beats — 11 orbits, 11 follows,
  3 cranes and 2 holds.
- `shots.json` is the compiled shot script, packed. Compile it with:

```sh
node cli/michiyuki.mjs compile examples/nagasaki-shipyards/plan.json \
  -o examples/nagasaki-shipyards/shots.json --pack \
  --dem "https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y}" \
  --dem-zoom 13 --dem-shift 2
```

The DEM zoom is 13, the compromise the route asks for: a tile is about
4.9 × 3.9 km and a pixel about 16 m, fine enough that the ground envelopes at
the yards — the Tomachi valley, the Naminohira shore — are read honestly,
while the long cruise leg, whose ground is mostly sea, does not fetch twice
the tiles for nothing.

## Why it is built this way

**Pose-matched joints.** A follow comes to rest with its camera one lead
(height × tan pitch) before its line's end; an orbit starts with its camera
one radius before its subject. So each orbit's start bearing is the arriving
follow's last heading, each follow leaves along the orbit's end bearing, and
the boundary keys take the pitch whose lead is the orbit's radius at the
height that puts the camera at the orbit's altitude over the measured ground
envelope. The radii and envelope corrections in the maker are measured, not
estimated: the first pass estimated them and the joints showed it (bearing
swings to 175°, 51° per second).

**Two cautions.** A short exit segment is erased by a long smoothing window:
a departure smoothed over 3,000 m ignored its 400 m exit point and started
175° off the orbit's end bearing. And the lead may not change too fast along
a line, above all where smoothing cuts a corner: the short Maehata-to-SSK hop
splits its lead change over a mid key and arrives at a gentler pitch than the
orbit's own, sliding the last stretch along the view axis.

**Radii the terrain allows.** An orbit's camera flies its circle at one
height. At Mitsubishi, under Mt. Inasa, a circle of 912 m ran into the
hillside; the plant is framed tight instead (fill 1.9, radius about 390 m,
the subject overflowing the frame), and its orbit turns 454° — the tour
arrives from the south-east and leaves to the north-west, and the long way
round is cheaper than cutting across its own joints. Koyagi and Oshima, with
water on the hill side, keep their wide circles (690 m and 868 m).

**Clusters.** Tomachi: the leg's line runs through Shimabara Dock's berth, so
the gaze crosses the yard as it passes, and Izutsu gets the orbit. A
landmark's gaze would not let go in time — the yards stand 380 m apart and the
camera comes to rest between them. Naminohira: Nagasaki Zosen and Shinnaga
are one block under one 86 m structure, so one orbit frames both, and the
departing leg rests its gaze on Shinnaga (a landmark) as it leaves.

## Compromises

- Shimabara Dock gets a framed pass, not an orbit (above).
- Mitsubishi's signature is the long orbit and a crane, not a waterline track
  along the Tategami strip: the strip is the shore the arrival and departure
  legs both use.
- Time on site at the majors: Koyagi 71.9 s (orbit and dock track),
  Mitsubishi 75.3 s (orbit and crane), Oshima 65.8 s (orbit and crane),
  SSK 79.7 s (orbit, two holds and crane).

## Measured (2026-12-14)

Compiled against the Mapterhorn Japan Bridge DEM at zoom 13, shift 2 m:
27 shots, 976.7 s in all, 399,899 bytes packed. `check()` reports no errors
and no warnings (the worst sampled bearing rate is 14.3° per second, under the
15° warning); the data edge is not checked by the compiler. Dorayaki's tour
lint, which checks the data edge too, reports no errors and no warnings, with
a lowest camera clearance of 24.3 m.

| # | Shot | Seconds |
| --- | --- | ---: |
| 1 | Orbit: Fukuoka Zosen | 35.9 |
| 2 | Hop: Fukuoka → Watanabe | 18.2 |
| 3 | Orbit: Watanabe | 36.6 |
| 4 | Leg: Watanabe → Koyagi | 21.0 |
| 5 | Orbit: Koyagi plant | 43.4 |
| 6 | Track: the length of the building dock | 28.5 |
| 7 | Leg: Koyagi → Izutsu, past Shimabara Dock | 53.9 |
| 8 | Orbit: Izutsu | 39.4 |
| 9 | Hop: Izutsu → Naminohira | 19.0 |
| 10 | Orbit: Nagasaki Zosen and Shinnaga | 42.8 |
| 11 | Leg: Naminohira → Mitsubishi, gaze on Shinnaga | 17.8 |
| 12 | Orbit: Mitsubishi main plant, the long way round | 67.3 |
| 13 | Crane: over the plant | 8.0 |
| 14 | Cruise: Nagasaki → Oshima | 106.5 |
| 15 | Orbit: Oshima main yard | 57.8 |
| 16 | Crane: over the yard | 8.0 |
| 17 | Leg: Oshima → Okishin, past the Hario towers | 68.4 |
| 18 | Orbit: Okishin | 43.5 |
| 19 | Leg: Okishin → Ito Tekko | 45.6 |
| 20 | Orbit: Ito Tekko | 30.1 |
| 21 | Leg: Ito Tekko → Maehata | 37.2 |
| 22 | Orbit: Maehata | 41.3 |
| 23 | Hop: Maehata → SSK, the swing round the point | 26.8 |
| 24 | Orbit: SSK | 62.7 |
| 25 | Hold: over the dock row | 4.0 |
| 26 | Crane: over the arsenal | 8.0 |
| 27 | Hold: the wide to the end | 5.0 |
