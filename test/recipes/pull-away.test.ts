import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, place, planOf, starts, tourOf } from "./helpers.js";

test("pull-away: a close hold, then a crane up, the look-at point kept", () => {
  assert.deepEqual(planOf("pull-away").beats.map((b) => b.motion.type), ["hold", "crane"]);
  const tour = tourOf("pull-away");
  const [, riseFrom, riseTo] = starts(tour) as [number, number, number];
  const a = tour.sample(0).camera;
  for (let t = 0; t < tour.duration; t += 0.5) {
    const c = tour.sample(t).camera;
    assert.ok(Math.abs(c.lng - a.lng) < 1e-5 && Math.abs(c.lat - a.lat) < 1e-5, `look-at moved at ${t} s`);
  }
  // The height at least doubles: a rise that is not seen is no reveal. The seconds are the compiler's.
  assert.ok(place(tour, riseTo).up > 2 * place(tour, riseFrom).up, `${place(tour, riseFrom).up} -> ${place(tour, riseTo).up} m`);
  // 40 m to 460 m up: the compiler plans 14.5 s from the ground-flow limit.
  assert.ok(riseTo - riseFrom >= 5 && riseTo - riseFrom <= 20, `the crane lasts ${riseTo - riseFrom} s`);
});

test("pull-away: the camera rises only, never goes sideways, and nothing jumps", () => {
  const tour = tourOf("pull-away");
  assertClean(tour);
  const [, riseFrom, riseTo] = starts(tour) as [number, number, number];
  let up = place(tour, riseFrom).up;
  for (let t = riseFrom; t <= riseTo; t += 0.25) {
    const p = place(tour, t);
    assert.ok(p.up >= up - 1e-6, `it sank at ${t} s`);
    up = p.up;
  }
  assert.ok(Math.abs(tour.sample(riseFrom).camera.bearing - tour.sample(riseTo).camera.bearing) < 1, "the bearing is kept");
});
