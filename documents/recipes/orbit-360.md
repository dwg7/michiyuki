# Orbit, once round

Plan: [`examples/plans/recipes/orbit-360.json`](../../examples/plans/recipes/orbit-360.json). Test: `test/recipes/orbit-360.test.ts`.

A hold shows the subject, then the camera goes all the way round it (`sweep_deg: 360`, clockwise) and ends where it began. The look-at
point, the distance and the pitch stay; only the bearing turns. The [quarter-turn orbit](orbit.md) shows two sides; this shows all four.

```json
{ "defaults": { "from": { "bearing_deg": 0 }, "max_bearing_rate_dps": 12 },
  "beats": [
    { "subject": "station", "framing": { "fill": 0.183, "pitch_deg": 60 }, "motion": { "type": "hold" }, "timing": { "duration_s": 3 } },
    { "subject": "station", "framing": { "fill": 0.183, "pitch_deg": 60 }, "motion": { "type": "orbit", "sweep_deg": 360 }, "timing": { "pace": 7 } } ] }
```

Measured: 1338 m (zoom 15.8) all the way round, pitch 60 degrees, 35.4 s, at most 12.0 degrees per second.

The test holds it to: the bearing turns by 360 degrees and ends facing the one it began with; the look-at point does not move; the
distance stays within 3% and the pitch within 1 degree; the turn stays under 15 degrees per second.

Learned:

- The orbit's `fill` equals the hold's here (0.183), where the quarter turn needed a larger one (0.233) to meet the same hold. The
  matching `fill` was found by measuring each, not by carrying one over to the other.
- At pace 7 the turn is 12.0 degrees per second, under the comfort limit; read the rate from `check()` when the pace changes.
