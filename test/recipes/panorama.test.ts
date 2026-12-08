import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, between, planOf, standing, STAND_TOLERANCE_M, tourOf } from "./helpers.js";

test("panorama: the camera stands still and turns, the pitch kept", () => {
  assert.deepEqual(planOf("panorama").beats.map((b) => b.motion.type), ["eye", "eye"]);
  const tour = tourOf("panorama");
  const home = standing(tour, 0), a = tour.sample(0).camera;
  let bearing = a.bearing;
  for (let t = 0; t <= tour.duration; t += 0.25) {
    assert.ok(between(standing(tour, t), home) < STAND_TOLERANCE_M, `the camera moved at ${t} s`);
    const c = tour.sample(t).camera;
    assert.ok(Math.abs(c.pitch - a.pitch) < 0.5, `pitch ${c.pitch} at ${t} s`);
    const step = ((c.bearing - bearing + 540) % 360) - 180;
    assert.ok(step >= -1e-6, `it turned back at ${t} s`);
    bearing = c.bearing;
  }
  assert.ok(Math.abs(((tour.sample(tour.duration).camera.bearing - a.bearing + 540) % 360) - 180) > 80, "it turned at least 80 degrees");
});

test("panorama: the turn is under the comfort limit, and nothing jumps", () => {
  const tour = tourOf("panorama");
  assertClean(tour);
  assert.ok(tour.duration >= 10 && tour.duration <= 30, `${tour.duration} s`);
});
