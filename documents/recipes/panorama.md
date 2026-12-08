# Panorama

Plan: [`examples/plans/recipes/panorama.json`](../../examples/plans/recipes/panorama.json). Test: `test/recipes/panorama.test.ts`.

The camera stands 1000 m over the subject and does not move: it turns a quarter of the way round, north to east, at one pitch. Two
`eye` beats at one place that differ in the bearing only. This is a pan, not an orbit: the camera turns where it stands, the look-at
point sweeps over the ground, and the subject is only the first thing seen.

```json
{ "beats": [
    { "subject": "station", "framing": { "pitch_deg": 70 }, "motion": { "type": "eye", "at": [139.7669, 35.6811], "bearing_deg": 0, "alt_m": 1000 }, "timing": { "duration_s": 3 } },
    { "subject": "station", "framing": { "pitch_deg": 70 }, "motion": { "type": "eye", "at": [139.7669, 35.6811], "bearing_deg": 90, "alt_m": 1000 } } ] }
```

Measured: 2000 m from the camera to the gaze (zoom 15.2) all through; 90 degrees in 18 s, peaking at 14.8 degrees per second.

The test holds it to: the camera's place stays within 10 m; the pitch stays within half a degree; the bearing only grows, and by at least
80 degrees; the turn stays under 15 degrees per second; it lasts 10 to 30 s.

Learned: the peak turn is 14.8 degrees per second, a hair under the comfort limit, whatever the turn (60 degrees took 12 s and peaked at
the same). The compiler plans an eye's turn to the limit; a pan that should be gentler has to be shorter in angle, not longer in time.
