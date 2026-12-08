# Pull back

Plan: [`examples/plans/recipes/pull-back.json`](../../examples/plans/recipes/pull-back.json). Test: `test/recipes/pull-back.test.ts`.

A hold close on the subject, then a `dolly` to a smaller `fill`: the camera backs straight away along its view axis until the city
around the subject shows. Only the distance changes. It is the dolly out of [push-in](push-in.md); [pull-away](pull-away.md) is the
same reveal by a crane up.

```json
{ "defaults": { "from": { "bearing_deg": 0 } },
  "beats": [
    { "subject": "station", "framing": { "fill": 0.2, "pitch_deg": 60 }, "motion": { "type": "hold" }, "timing": { "duration_s": 3 } },
    { "subject": "station", "framing": { "fill": 0.08, "pitch_deg": 60 }, "motion": { "type": "dolly" } } ] }
```

Measured: 1227 m to 3033 m (zoom 15.9 to 14.6), 10.9 s.

The test holds it to: the bearing and the pitch stay; the look-at point does not move; the camera's distance never decreases and ends at
least twice what it began; it eases in and out (slower at both ends than in the middle); the dolly lasts 5 to 20 s.

Learned:

- The dolly's seconds are the compiler's (10.9 s here), as for every `dolly`.
- Ending on the dolly is the point: a `hold` after it would go back to its own `fill`'s distance.
