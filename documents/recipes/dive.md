# Dive

Plan: [`examples/plans/recipes/dive.json`](../../examples/plans/recipes/dive.json). Test: `test/recipes/dive.test.ts`.

A hold high above the subject, then the camera sinks toward the street: the height falls, the look-at point and the bearing stay, and
the view tips toward the horizon. It is a `crane` that goes down; the compiler's crane rises or sinks to the framing's `height_m`.

```json
{ "defaults": { "from": { "bearing_deg": 0 } },
  "beats": [
    { "subject": "station", "framing": { "fill": 0.12, "pitch_deg": 45 }, "motion": { "type": "hold" }, "timing": { "duration_s": 3 } },
    { "subject": "station", "framing": { "fill": 0.12, "height_m": 250, "pitch_deg": 45 }, "motion": { "type": "crane" } } ] }
```

Measured: the camera goes from 2021 m up to 250 m up, the distance from 2858 m (zoom 14.7) to 2036 m (zoom 15.2), the pitch from 45 to
82.9 degrees; the crane lasts 12.6 s and peaks at 415 m/s, the scale of the move.

The test holds it to: the look-at point and the bearing do not move; the height ends under a quarter of what it began and never rises
on the way; the pitch never passes 85 degrees, the most the page's map can show.

Learned: a first try at 150 m up ended at a pitch of 85.8 degrees. MapLibre clamps the pitch to the map's `maxPitch` (85 in
`examples/recipes.html`) without a word, so the camera was not where the plan said it was. Pitch near the horizon is a view the page
cannot give; the test names that limit.
