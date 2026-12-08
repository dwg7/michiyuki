# Lines that carry their heights

A plan's line is a list of places to fly along, `[lng, lat]` in the order flown. It may instead give a height
on every point:

```json
"lines": { "deck": { "name": "deck", "path": [[138.9401, 34.7921, 223.0], ["...", "...", "..."]] } }
```

The height is in metres above sea level, and it is all or none: heights on some of a line's points only are a
compile error.

A `follow` over such a line runs on the line's own surface rather than the ground model's. The surface the
camera's height is measured from, the envelope that keeps it clear of what it flies over, and the clearance
the checks report are all read from the line, and the ground model is not asked for that beat. The envelope
also narrows: over unknown ground it reaches `FOLLOW_SMOOTH_M` either way of the camera-to-gaze corridor,
guarding against ground beside the line that nobody surveyed; over a surface the line itself states, it runs
only from the camera to its gaze. On a steady grade the wide window lifts the camera toward the highest
ground within it (200 m behind a 6% grade is 12 m higher); the narrow one holds the camera at its framing
height over the deck.

## Why

The ground under a bridge is not the bridge. The Kawazu loop tour (examples/kawazu-loop) rides a viaduct whose
deck a bare-earth elevation model cannot see: read from the model, the follow's camera floated at a height
that kept it clear of the hillside the deck is bolted to. The tour was therefore written as a chain of `eye`
shots stating each camera outright — which flies, but in pulses, one easing per eye. With the deck's measured
heights on the line, the same ride is one `follow`: the speed is planned along the whole descent, and nothing
pulses. The deck heights there are measured from the tileset the tour is flown over; the line is where such
measurements belong, since a line is the plan's own statement of the surface it follows.
