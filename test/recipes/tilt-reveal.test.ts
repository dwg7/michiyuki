import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, between, planOf, standing, STAND_TOLERANCE_M, tourOf } from "./helpers.js";

test("tilt-reveal: the camera stands still and tilts from looking down to looking out", () => {
  assert.deepEqual(planOf("tilt-reveal").beats.map((b) => b.motion.type), ["eye", "eye"]);
  const tour = tourOf("tilt-reveal");
  const home = standing(tour, 0);
  let pitch = tour.sample(0).camera.pitch;
  assert.ok(pitch <= 15, `starts looking down: pitch ${pitch}`);
  for (let t = 0; t <= tour.duration; t += 0.25) {
    assert.ok(between(standing(tour, t), home) < STAND_TOLERANCE_M, `the camera moved at ${t} s`);
    const c = tour.sample(t).camera;
    assert.equal(c.bearing, tour.sample(0).camera.bearing, `bearing at ${t} s`);
    assert.ok(c.pitch >= pitch - 1e-6, `it tilted back at ${t} s`);
    pitch = c.pitch;
  }
  assert.ok(pitch >= 70, `ends looking out: pitch ${pitch}`);
});

test("tilt-reveal: slow enough to read, in a view the page can show, nothing jumps", () => {
  const tour = tourOf("tilt-reveal");
  assertClean(tour);
  assert.ok(tour.duration >= 10 && tour.duration <= 30, `${tour.duration} s`);
  assert.ok(tour.sample(tour.duration).camera.pitch <= 85);
});
