# Spiral in

Plan: [`examples/plans/recipes/spiral-in.json`](../../examples/plans/recipes/spiral-in.json). Test: `test/recipes/spiral-in.test.ts`.

A wide hold, then half a turn round the subject while closing in at one height: the bearing turns, the distance falls, and the view
tips toward straight down. An orbit whose `fill` is larger than the hold's starts from the hold's distance and ends at its own, which is a
spiral.

```json
{ "defaults": { "from": { "bearing_deg": 0 }, "max_bearing_rate_dps": 12 },
  "beats": [
    { "subject": "station", "framing": { "fill": 0.1, "pitch_deg": 60 }, "motion": { "type": "hold" }, "timing": { "duration_s": 3 } },
    { "subject": "station", "framing": { "fill": 0.3, "pitch_deg": 60 }, "motion": { "type": "orbit", "sweep_deg": 180 }, "timing": { "pace": 7 } } ] }
```

Measured: the distance goes from 2429 m (zoom 14.9) to 1403 m (zoom 15.7) at a height of 1215 m, the pitch from 60 to 30 degrees; the
orbit lasts 24.8 s and turns at most 12.1 degrees per second.

The test holds it to: the bearing turns by the sweep; the look-at point stays; the distance falls by at least 30% and never grows on the
way; the height stays within 3%; the turn stays under 15 degrees per second.

Learned:

- It is the orbit's mismatch to the hold that makes the spiral: the orbit recipe matches the two fills so that the distance stays, this one
  does not. What stays is the height, so the pitch falls toward straight down as the radius shrinks.
- For a long, thin footprint the distance an orbit settles at depends on the bearing it ends at: a sweep of 120 degrees ended at a pitch of
  0.2 degrees (straight down), 180 degrees at 30. Measure the end of the spiral for the sweep you use.
- A half turn at this radius takes 25 s at pace 7 and 12 degrees per second. Pace 8 gives 22 s at 13.9, near the limit.
