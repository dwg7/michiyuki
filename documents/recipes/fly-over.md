# Fly-over

Plan: [`examples/plans/recipes/fly-over.json`](../../examples/plans/recipes/fly-over.json). Test: `test/recipes/fly-over.test.ts`.

A quarter round Tokyo Station, a `travel` along Gyoko-dori to Nijubashi (the bridge before the Imperial Palace), and a quarter round
that. The travel leaves the first orbit where it ends and arrives at the second where it begins, so the three are one flight.
Nijubashi's footprint (about 120 x 110 m) is approximate, as the station's is.

```json
{ "places": { "gyoko": { "name": "Gyoko-dori, west of the station", "at": [139.7650, 35.6820] } },
  "defaults": { "pitch_deg": 60, "clearance_m": 100, "max_ground_flow": 1.0, "from": { "bearing_deg": 0 } },
  "beats": [
    { "subject": "station", "framing": { "fill": 0.25, "pitch_deg": 60 }, "motion": { "type": "orbit", "sweep_deg": 90 }, "timing": { "pace": 6 } },
    { "subject": "station-to-nijubashi", "motion": { "type": "travel", "via": [ { "place": "gyoko", "max_ground_flow": 1.0 } ] } },
    { "subject": "nijubashi", "framing": { "fill": 0.25, "pitch_deg": 60 }, "motion": { "type": "orbit", "sweep_deg": 90 }, "timing": { "pace": 4 } } ] }
```

Measured: 81.1 s in all (orbit 13.8 s, travel 53.7 s, orbit 13.6 s); zoom 15.9 to 17.1; at most 11.6 degrees per second.

The test holds it to: the gaze starts within 10 m of the station and ends within 10 m of Nijubashi; during the travel the camera's
distance to Nijubashi never grows by more than 30 m and ends under 0.6 of what it began; the lowest clearance is at least 90 m; the
flight lasts 40 to 120 s.

Learned:

- The travel is long because the two subjects are 0.8 km apart and the flight leaves the first orbit at its own radius (an earlier try
  with a wider first orbit was a 2.4 km flight of 72 s at the default pace). The plan here measured 53.7 s.
- A small `fill` for Nijubashi (0.15) made `check()` warn that the last place was within stand-off; 0.25 does not.
