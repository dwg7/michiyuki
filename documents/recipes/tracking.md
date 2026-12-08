# Tracking

Plan: [`examples/plans/recipes/tracking.json`](../../examples/plans/recipes/tracking.json). Test: `test/recipes/tracking.test.ts`.

The gaze runs a line (a street, a river, a railway) from its first point to its last, the camera behind it on the same line, at the
speed asked for. The line is the subject. Here it is the Chuo Line's viaduct from Kanda to Tokyo Station, 1.2 km, running
south-southwest. The course is [`examples/data/chuo-line-kanda-tokyo.geojson`](../../examples/data/chuo-line-kanda-tokyo.geojson): the track
traced from OpenStreetMap, kept to six points, under the ODbL, (c) OpenStreetMap contributors (see
[`examples/data/README.md`](../../examples/data/README.md)). `examples/recipes.html` shows that credit while this recipe is chosen.

```json
{ "lines": { "chuo": { "name": "Chuo Line, Kanda to Tokyo", "path": [[139.7708, 35.6918], [139.7702, 35.6902], [139.7689, 35.687], [139.7677, 35.684], [139.7668, 35.6822], [139.7664, 35.6813]] } },
  "beats": [ { "subject": "Chuo Line, Kanda to Tokyo", "framing": { "height_m": 800, "pitch_deg": 55 }, "motion": { "type": "follow", "line": "chuo", "speed_mps": 60 } } ] }
```

Measured: a 1.2 km line takes 44.4 s at 800 m up (zoom 15.7); the camera peaks at 55 m/s (60 asked is a ceiling); the bearing stays
within 3 degrees of 197, the turn at most 0.1 degrees per second.

The test holds it to: the plan's line is the GeoJSON file's, point for point; the gaze starts within 5 m of the first point and ends within 5 m of the last, and never goes back along the
chord; the camera never goes faster than asked; its bearing follows the line's chord within 25 degrees. Nothing in it assumes a direction:
the same test held an east-running street before.

Learned: the follow starts and ends at rest, so a line is limited by acceleration as much as by speed: 1.2 km at 60 m/s alone would be
21 s. The seconds are about 37 per kilometre here, and `follow` does not take `pace`. A height of 300 m (zoom 17.2) showed the track
and little else; 800 m shows the viaduct among the buildings it crosses.
