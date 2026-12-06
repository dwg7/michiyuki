# Changes

## 0.2.0 (unreleased)

For MapLibre GL JS users (issue #1).

- `michiyuki/maplibre`: `attachTour(map, { url | tour })` loads, compiles or reads, adds the control and plays.
- `michiyuki compile`: a director plan into a shot script, over Terrarium PNG elevation tiles, with the checks in `_check`.
- **Breaking:** `PlaybackState` no longer has `buffering`. A host gives its own state:
  `{ kind: "host", text, button?, progress?, lamp?, busy?, title? }`. `ShotControl` animates its stripes itself.
- The example page uses the adapter.

## 0.1.0 (2026-12-05)

The camera of dwg7/dorayaki (`camera/` at 70a9a27) as its own package, with its history. The code is unchanged but for one comment.
Compiled shot scripts still name `camera/director-plan.ts` in their `_note`, so that plans compile to the same bytes as before.
