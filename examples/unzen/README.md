# Unzen: from the Ariake Sea up to Heisei-shinzan

A tour of Unzen, the volcano of the 1990 to 1995 eruption, in 6 minutes 8 seconds. It comes in from the Ariake Sea, climbs the
Mizunashi river (the way the pyroclastic flows came down) over the town and the fan, goes once round the Heisei-shinzan lava dome,
and crosses Fugen-dake and Nita pass to end over Unzen Onsen. It is deliberately slow and has no captions: the 1991 pyroclastic
flows took lives.

The tour is framed for the dorayaki-nagasaki tileset (airborne point clouds as Gaussian splats). The Dorayaki card for Nagasaki
plays it.

## Files

| file | what it is |
| --- | --- |
| `plan.json` | the director plan: one follow up the river, an orbit, a travel, an orbit |
| `shots.json` | the compiled shot script (4 shots, 368.3 s) |

The places and the river line were given by hand, with the names of the GSI vector tile basemap as the guide; the line was looked
at in the viewer, not surveyed.

`shots.json` was compiled by Dorayaki (`npm run plan:compile`, michiyuki 0.5.0) on its terrain, the mapterhorn-japan-bridge tiles
of stars.optgeo.org at zoom 16, lowered 2 m. `michiyuki compile` was not run on this plan.

## Measured (2026-12-17)

Dorayaki's tour linter (tile sizes of the Nagasaki archive, the same terrain, a 1280 x 800 viewport): 0 errors, 0 warnings, the
camera at least 354 m over the ground. The flight: no cuts. The tour is heavy: about 930 MB of tiles; at 8 MB/s it needs about
5 s of waiting before it plays, at 2.4 MB/s tiles arrive late. Played once from start to end in Dorayaki's viewer.

## Credit

The splats are made from Nagasaki Prefecture's point clouds (Open Nagasaki, CC BY 4.0).
