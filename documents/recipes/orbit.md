# Orbit

Plan: [`examples/plans/recipes/orbit.json`](../../examples/plans/recipes/orbit.json). Test: `test/recipes/orbit.test.ts`.

A hold shows the subject, then the camera goes a quarter of the way round it (`sweep_deg: 90`, clockwise). The look-at point, the
distance and the pitch stay; only the bearing turns, so the subject's sides show one after the other.

```json
{ "defaults": { "from": { "bearing_deg": 0 }, "max_bearing_rate_dps": 12 },
  "beats": [
    { "subject": "station", "framing": { "fill": 0.183, "pitch_deg": 60 }, "motion": { "type": "hold" }, "timing": { "duration_s": 3 } },
    { "subject": "station", "framing": { "fill": 0.233, "pitch_deg": 60 }, "motion": { "type": "orbit", "sweep_deg": 90 }, "timing": { "pace": 6 } } ] }
```

Measured: 1338 m (zoom 15.8) all the way round, pitch 60 degrees, 14.6 s, at most 10.3 degrees per second.

The test holds it to: the bearing turns by the sweep; the look-at point does not move; the distance stays within 5% and the pitch within
1 degree all the way round; the turn stays under 15 degrees per second.

Learned:

- The seconds are set by the acceleration limit before the turn rate, and they grow with the radius. At the default pace the quarter
  round lasts 88 s here (30 s at 156 m on a 150 m square block). Pace 6 gives 14.6 s at 10.3 degrees per second (pace 8: 10.9 s at
  13.7). On the 150 m block pace 3 turned at 18, past the comfort limit, and `check()` said so, so pace 2 was the one there. Read the
  rate from `check()`, not from a rule of thumb.
- An orbit closes in or out from the hold's distance to its own as it starts, so the two `fill`s must be matched by measuring: for
  this long, thin footprint an orbit at fill 0.233 meets a hold at 0.183 (1338 m both). The hold's own fill sets the zoom: 0.183 is
  zoom 15.8.
