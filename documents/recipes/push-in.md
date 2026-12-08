# Push-in

Plan: [`examples/plans/recipes/push-in.json`](../../examples/plans/recipes/push-in.json). Test: `test/recipes/push-in.test.ts`.

A wide hold shows where a subject lies among its surroundings, one `dolly` brings the camera along its view axis until the subject
fills the screen, a hold lets the viewer read it. Only the distance changes: the bearing and the pitch stay.

```json
{ "defaults": { "from": { "bearing_deg": 0 } },
  "beats": [
    { "subject": "station", "framing": { "fill": 0.088 }, "motion": { "type": "hold" }, "timing": { "duration_s": 3 } },
    { "subject": "station", "framing": { "fill": 0.176 }, "motion": { "type": "dolly" } },
    { "subject": "station", "framing": { "fill": 0.176 }, "motion": { "type": "hold" }, "timing": { "duration_s": 3 } } ] }
```

Measured: the camera comes from 1892 m (zoom 15.3) to 965 m (zoom 16.3); the dolly lasts 11.9 s and peaks at 227 m/s, the scale of the move.

The test holds it to: the bearing and the pitch of the wide hold are kept to the landing; the range falls by at least a quarter; the
camera moves less in the last second of the push than in the middle one (it slows into the landing).

Learned:

- The fill that frames a long, thin building at street scale is small: a fill of 0.7 put the camera 311 m from the station, zoom 17.9,
  too close to see where it stands. Pick the fill from the zoom you want to see (fills of 0.088 and 0.176 are zoom 15.3 and 16.3).
- The seconds of the dolly follow the distance it crosses: 6 s for 311 m to 222 m, 11.9 s for 1892 m to 965 m, 8.6 s for 212 m to 130 m
  on a 150 m square block. A push that should read as one gesture asks for a change of about one zoom level.
