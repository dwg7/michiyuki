# Kawazu loop bridge

A tour of the Kawazu-Nanadaru loop bridge (the Nanadaru viaduct) on Route 414 in Kawazu, Shizuoka: a double loop that drops the road some 45 m in two full turns. The camera sees the whole spiral from across the river, flies to the road, follows it down — in over the approach, twice round, out along the valley — and pulls up to look back.

The road is the subject here, not a building, and it leaves the hillside: the elevation model under the line is the valley, not the deck. Heights are over the modelled ground, and the framing height (110 m) carries the deck's clearance inside it; see *What check() says*.

| File | What it is |
| --- | --- |
| `plan.json` | the director plan (subjects, the road as a line, five beats) |
| `shots.json` | the shot script, compiled by `michiyuki compile` over the elevation model, with `_check` |
| `path.json` | the road's centre line, 1,860 m, densified to about 8 m |
| `make-plan.py` | writes `plan.json` from `path.json`; its docstring records how the line was chained and why the plan is shaped this way |

Compile: `michiyuki compile plan.json -o shots.json --dem "https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y}" --dem-zoom 16 --dem-shift 2`.

## The tour (235.9 s)

| # | Beat | Time |
| --- | --- | --- |
| 1 | The whole spiral from the north-west, across the river (eye, hold) | 0–6 s |
| 2 | Across and down to the road's start, above the north approach (eye) | 6–29 s |
| 3 | Down the road: the approach, the two turns, the exit (follow, stated 20 m/s) | 29–192 s |
| 4 | Pull up beyond the exit, turning half-way back (eye) | 192–216 s |
| 5 | Pull up and back: the whole spiral, the way it came (eye) | 216–236 s |

## The line

Route 414's centre line is OpenStreetMap's, chained from the ways of route relation [8824623](https://www.openstreetmap.org/relation/8824623) that cross the bridge, taken in relation order and reversed so the tour descends. The relation order is the driven order, and it is load-bearing: the two turns share junctions in the road graph, so chaining by shortest or straightest continuation threads through the crossings and misses the loops (both were tried; the longest such chain winds only about 220° around the loop centre, against the relation chain's 860°).

## What `check()` says (2026-12-08; compiled over the Mapterhorn Japan Bridge elevation model, zoom 16, lowered 2 m)

One warning remains: **turning, shot 3: 19.3 degrees per second**, against the limit of 15. It is localised at the entry to the first turn (about t = 90 s), where the camera is still at 17 m/s and its look-ahead point, 92 m ahead at pitch 40, is already around the turn. The pitch is the lever that moved it — 25.2 at pitch 60 (a 191 m look-ahead), 21.0 at pitch 50, 19.3 at pitch 40 — and the rest of the flight is inside every limit: inside the turns the follow's own speed plan slows it to 6–7 m/s (bearing 9–12 degrees per second), the pull ups peak at 13.5, and the lowest the camera flies is about 110 m over the modelled ground. Not checked: data-edge.

Two things the measurements settled while the plan was shaped:

- **The height is 110 m because the ground is the valley.** At a framing height of 40 m the compiled camera fell as much as 45 m *below* the modelled ground where the line passes under its own upper turn — the compiler's ground envelope reads the hillside the upper road is cut into, not the lower deck. At 95 m the deficit was 1.8 m; 110 m clears it.
- **The descent is one follow.** Splitting it at the loops, with or without an orbit stop at the top, made the joints whip the camera (a measured 143 m/s at a follow-to-orbit joint), while the single follow's speed plan handles the turns itself.

## Credit

The road line is © OpenStreetMap contributors, available under the Open Database License (ODbL). The elevation model is the Mapterhorn Japan Bridge model, served from stars.optgeo.org.
