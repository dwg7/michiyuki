# Pull-away

Plan: [`examples/plans/recipes/pull-away.json`](../../examples/plans/recipes/pull-away.json). Test: `test/recipes/pull-away.test.ts`.

A close hold on the subject, then the camera rises above it until the surroundings show, the look-at point kept, and rests there. The
rise is a `crane`: the height changes and the bearing does not.

```json
{ "defaults": { "from": { "bearing_deg": 0 } },
  "beats": [
    { "subject": "station", "framing": { "fill": 0.193 }, "motion": { "type": "hold" }, "timing": { "duration_s": 3 } },
    { "subject": "station", "framing": { "fill": 0.193, "height_m": 2540 }, "motion": { "type": "crane" } } ] }
```

Measured: the camera goes from 302 m up to 2540 m up, the distance from 884 m (zoom 16.4) to 2672 m (zoom 14.8), the pitch from 70 to
18 degrees; the crane lasts 12.8 s and peaks at 516 m/s, the scale of the move (a zoom out of 1.6 levels).

The test holds it to: the look-at point does not move; the camera's height more than doubles and never falls on the way; the bearing
is kept.

Learned: a hold after the crane frames by fill, so it went back to the close distance, a jump that `assertClean` caught. The tour ends
on the crane. The peak speed is the view axis lengthening while the pitch falls: if that is too much for a
tour, ask for a lower `height_m` or a `pace` under 1.
