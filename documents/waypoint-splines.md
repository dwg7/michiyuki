# Waypoint splines: flying through points, and whether michiyuki needs it

A note for discussion, not a proposal to change the schema. It compares one outside camera model with
michiyuki's motions and asks whether the missing shape is worth adding, and when.

The outside model is the scenes editor Kenji Yoshida built for ortho-earth, in his words in the
UNopenGIS/7 discussion (issue 1038, 2026-12-08), offered as a reference for demo filming. Its camera
has two primitives and one composition:

- **flyto**: move to a place and a view.
- **grade**: glide (a run along the ground).
- **Waypoints with a spline**: name several points the camera passes through, and the editor joins
  them with a spline curve and films along it, drone-style.

Around the camera, the finished path is saved as JSON, edited and reused; subtitles go on the film;
the film is rendered at 60 fps and written out as mp4, even from a slow machine.

## The two models side by side

| Scenes editor | michiyuki |
| --- | --- |
| flyto (go to a place and view) | an `eye` beat states where the camera stands and how it looks; an `orbit`, `dolly` or `crane` beat frames a subject and moves around it |
| grade (glide along the ground) | `follow` (the gaze and the camera run a named line) or a compiled `track` shot (a path with a planned speed) |
| waypoints joined by a spline | no single motion; see below |
| the path as JSON, saved and reused | the same idea: a plan compiles to a shot script, both JSON ([camera-api.md](camera-api.md)) |
| subtitles, mp4 out | not in michiyuki: a shot's `intent` is written for subtitles, but nothing renders a film |

The vocabularies mostly line up. The one shape with no counterpart is the spline through waypoints.

## How close michiyuki gets today

**A chain of `eye` beats.** Each beat states a place, a height and a bearing; after another `eye`
beat the camera flies there in a straight line with easing (`rise_m` lifts the way). Chained, this is
a polyline through the points, with a joint (`join_s`) at each. The camera does pass through every
point. What it does not do: curve. Between points the way is straight, and the bearing takes the
short way round at each point on its own, so a chain reads as legs, not as one flight.

**A `travel` beat.** A travel goes from one subject to the next through named `via` places, each
with its own height, looking ahead along the way. It compiles to a `track` shot, whose motion rounds
the path's corners (`roundCorners`: each corner is replaced by a quadratic curve that starts and ends
`radius` metres before and after it) and plans the speed from limits (cruise, sideways acceleration,
heading rate). This is the closest relative: points, a curve, a planned speed. The differences are
the point of this note:

- The points are places in the plan (subjects with names and footprints), not camera viewpoints.
  A travel has no framing of its own; what is framed is the subjects at its two ends.
- The curve does not go through the points. Corner rounding cuts inside each corner on purpose:
  the camera's path is smooth because it leaves the line, not because it threads the points.
- What the camera looks at is the way ahead (or a place named in `look_on_the_way` as it passes),
  never a view stated per point.

**A `follow` on a line.** A line is a dense list of points, and the compiler smooths it
(`smooth_m`, a box-mean width; 200 m unless a plan says otherwise). The gaze runs the line and the
camera follows it. A line is geometry first: it says where the ground runs, not where the camera
should be or what it should see at each point.

**A `track` shot written by hand.** The shot script takes a path as data, with per-point leads and
drops, and the same corner rounding and speed planning. Still a path to be sampled and rounded,
not a sparse list of viewpoints to be threaded.

## What cannot be said

1. **A point list as the flight itself.** Nowhere does a plan say "the camera passes through these
   viewpoints, in this order" and leave the curve to the compiler. The authored things are subjects
   (framed), lines (followed) and poses (an `eye` at each end of a leg).
2. **A view per point on one curve.** A waypoint in the scenes editor carries its view with it, and
   the spline carries the view between points. In michiyuki a view belongs to a beat; between beats
   the joints blend, but a single motion cannot state a bearing or a pitch at each of its points
   (a follow's `framing_at` states height and pitch at points of its line — for the gaze's line,
   not for a camera threading points).
3. **Continuity of speed through the points.** A spline's curvature is set by the points alone;
   close points make tight turns. michiyuki's answer elsewhere is to plan the speed from the
   curvature (the track motion's speed profile) and to check the result before playing. A spline
   motion would need the same treatment, or its tours could not be checked like the others.

This repository has already measured the neighbouring design. [camera-api.md](camera-api.md) reads
murorantiles' tour: waypoints joined by a centripetal Catmull-Rom through the look-at points, walked
at a fixed duration. Its look-at point moved calmly; its camera, hundreds of metres behind the point
and turning with every bend, did not (bearing and jerk far past the limits a michiyuki tour is
checked against). A spline is not one thing: through the look-at points, through the camera's own
points, and with or without a planned speed are different cameras.

## A sketch, if it is ever added

One shape, for discussion only. A plan motion that threads stated viewpoints, leaving the curve and
the speed to the compiler, as a `track`'s motion does:

```json
{
  "purpose": "Through the gates of the yard, low, and out over the water.",
  "subject": "shipyard",
  "motion": {
    "type": "through",
    "points": [
      { "place": "gate", "height_m": 30 },
      { "at": [129.85, 32.73], "height_m": 45, "look": "dry-dock" },
      { "place": "pier-end", "height_m": 80 }
    ],
    "speed_mps": 25
  }
}
```

Each point is a place in the plan or a bare `[lng, lat]`, with a height and, where the gaze is not
simply ahead, a subject to look at. The compiler would lay a curve through the points (a Catmull-Rom
in local metres), plan the speed on it with the track motion's limits, and the flight would be
checked like any other: turning, ground flow, clearance. The sketch deliberately reuses what exists
(places, heights, the speed profile, `check()`); the only new thing is the curve through the points.

## Recommendation

Do not add it now. Let a tour ask for it.

- Every tour written so far is said with subjects and lines: the recipes
  ([shot-recipes.md](shot-recipes.md)) with orbits, dollies, cranes and follows; radio department
  with a follow and its landmarks; the long tours ahead (a road to follow, places to travel between,
  an airfield to descend to) all have the same shape.
- The cost is not the curve. It is keeping the promise every other motion keeps: speed planned from
  limits, and a flight that can be checked before it plays. That work is only worth doing against a
  real flight that needs threading.
- The trigger is concrete: a tour whose honest description is a list of viewpoints with no line
  under them and no single subject — a drone pass through gates, between towers, over a yard. When
  one arrives, this note and its sketch are the starting point, and the tour itself is the test of
  whether the shape earns its place.
