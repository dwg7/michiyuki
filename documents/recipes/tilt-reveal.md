# Tilt reveal

Plan: [`examples/plans/recipes/tilt-reveal.json`](../../examples/plans/recipes/tilt-reveal.json). Test: `test/recipes/tilt-reveal.test.ts`.

The camera stands 1000 m over the subject and does not move: it looks straight down at first, then tilts up until it looks out toward
the horizon, and the city opens out. Two `eye` beats at one place that differ in the pitch only; the second flies from the first, and
where the place is the same it only turns.

```json
{ "beats": [
    { "subject": "station", "framing": { "pitch_deg": 10 }, "motion": { "type": "eye", "at": [139.7669, 35.6811], "bearing_deg": 0, "alt_m": 1000 }, "timing": { "duration_s": 3 } },
    { "subject": "station", "framing": { "pitch_deg": 75 }, "motion": { "type": "eye", "at": [139.7669, 35.6811], "bearing_deg": 0, "alt_m": 1000 } } ] }
```

Measured: the pitch goes from 10 to 75 degrees; the distance (to where the gaze meets the ground) from 1015 m (zoom 16.2) to 2000 m
(zoom 15.2); 3 s then 19.5 s. The camera's place does not change.

The test holds it to: the camera's place stays within 10 m for the whole tour; the bearing stays; the pitch only rises, from 15 degrees or
less to 70 or more and never past 85; it lasts 10 to 30 s.

Learned:

- The seconds of a tilt are the compiler's too (19.5 s for 65 degrees), and `speed_mps` does not change them: with no distance to fly the
  time comes from the turn.
- At 300 m up the same tilt was zoom 18 at its start and filled the screen with the street. The height is the framing: 1000 m for a
  station among its streets.
