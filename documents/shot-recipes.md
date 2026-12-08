# Shot recipes

Camera moves for a tour, each as a director plan in `examples/plans/recipes/` that a test in `test/recipes/` compiles and checks.
The recipes are the familiar drone-camera moves; one is listed when michiyuki can write it with the motions it has.

The numbers in the pages are measured, not asked for: flat ground, a 1280 x 800 viewport, Tokyo Station's Marunouchi building as a
rough 320 x 80 m footprint. The views are framed at zoom 14.6 to 17.1, so that the station is seen among its streets.

Version 0.x: an experiment. A recipe is added with its plan and its test, in the same change. A recipe moves the camera: a still shot
(an establishing hold, a top-down view) is a single `hold` beat and needs no recipe.

| Recipe | Use it to | Motions | Seconds |
| --- | --- | --- | --- |
| [Push-in](recipes/push-in.md) | bring the eye to one thing | `hold`, `dolly`, `hold` | 3 + 11.9 + 3 |
| [Orbit](recipes/orbit.md) | show a thing's sides | `hold`, `orbit` | 3 + 14.6 |
| [Orbit, once round](recipes/orbit-360.md) | show all four sides | `hold`, `orbit` | 3 + 35.4 |
| [Tracking](recipes/tracking.md) | follow a street, a river, a railway | `follow` | 44 (1.2 km) |
| [Pull back](recipes/pull-back.md) | show the city around it, by a dolly | `hold`, `dolly` | 3 + 10.9 |
| [Pull-away](recipes/pull-away.md) | show what surrounds it | `hold`, `crane` | 3 + 12.8 |
| [Dive](recipes/dive.md) | go down to the street | `hold`, `crane` | 3 + 12.6 |
| [Spiral in](recipes/spiral-in.md) | come closer while showing the sides | `hold`, `orbit` | 3 + 24.8 |
| [Tilt reveal](recipes/tilt-reveal.md) | open out the view from straight down | `eye`, `eye` | 3 + 19.5 |
| [Panorama](recipes/panorama.md) | look round from one place | `eye`, `eye` | 3 + 18 |
| [Fly-over](recipes/fly-over.md) | go from one place to the next | `orbit`, `travel`, `orbit` | 13.8 + 53.7 + 13.6 |

## What every recipe's test holds it to

`assertClean` in `test/recipes/helpers.ts`: the plan compiles without a diagnostic; `check()` made every check the recipe needs and
found nothing; no cut, no bearing rate past the comfort limit (15 degrees per second); the camera is at the same place on both sides of
every joint. Each recipe adds what it promises (the look-at point stays, the bearing stays, the gaze never goes back, and so on).

## What the tests taught, for every recipe

- The seconds of a `dolly`, `orbit`, `crane` and `follow` are the compiler's, planned from the ground-flow limit, the acceleration
  and the turn rate. A recipe cannot ask for them; it asks for a change (a fill, a sweep, a height, a line) and reads the seconds from
  `tour.reports`. Only a `hold` has the seconds a plan gives. `timing.pace` scales them (an orbit at pace 2 lasts half as long and turns
  twice as fast), and `check()` says when that is too much.
- A short move is limited by acceleration, not by speed: a 1.2 km line at 60 m/s would take 21 s, and takes 44 s because the camera
  starts and ends at rest.
- A plan that does not say where to look from is placed on the sea side, and fails to compile where `isSea` is false. Say it once in
  `defaults.from: { bearing_deg }`; a beat that says it differently is another side for the compiler.
- A `hold` frames by `fill`. After a `crane` it goes back to the fill's distance, a jump; end the tour on the crane.
- An `eye` stands where it is put: two eyes at one place make a pan or a tilt, and the seconds are planned from the turn (a turn of 90
  degrees took 18 s, 65 degrees of tilt 19.5 s). The compiler gives a pan its peak turn at the comfort limit (14.8 degrees per second).
- A recipe's view has to be one the page can show. The map in `examples/recipes.html` pitches to 85 degrees at most and clamps the
  rest silently, so a recipe that asks for more is not played as written; the dive's test holds it under that.

Left out: a rise over a ridge and a glance to the side. An `eye` flight takes 3 x distance / peak speed, so 600 m took about a minute,
and a landmark ahead of the route turns the gaze very little.
