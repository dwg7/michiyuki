import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, PAGE_MAX_PITCH, place, planOf, starts, tourOf } from "./helpers.js";

test("dive: a high hold, then a crane down, the look-at point and the bearing kept", () => {
  assert.deepEqual(planOf("dive").beats.map((b) => b.motion.type), ["hold", "crane"]);
  const tour = tourOf("dive");
  const [, from, to] = starts(tour) as [number, number, number];
  const a = tour.sample(from).camera;
  for (let t = from; t <= to; t += 0.5) {
    const c = tour.sample(t).camera;
    assert.ok(Math.abs(c.lng - a.lng) < 1e-5 && Math.abs(c.lat - a.lat) < 1e-5, `look-at moved at ${t} s`);
    assert.equal(c.bearing, a.bearing, `bearing at ${t} s`);
  }
  // It goes down by a clear margin (a quarter of the height or less is left), and never up on the way.
  assert.ok(place(tour, to).up < 0.25 * place(tour, from).up, `${place(tour, from).up} -> ${place(tour, to).up} m`);
  let up = place(tour, from).up;
  for (let t = from; t <= to; t += 0.25) { const h = place(tour, t).up; assert.ok(h <= up + 1e-6, `it rose at ${t} s`); up = h; }
  assert.ok(to - from >= 5 && to - from <= 25, `the dive lasts ${to - from} s`);
});

test("dive: the view stays one the page can show, and nothing jumps", () => {
  const tour = tourOf("dive");
  assertClean(tour);
  for (let t = 0; t <= tour.duration; t += 0.25) assert.ok(tour.sample(t).camera.pitch <= PAGE_MAX_PITCH, `pitch ${tour.sample(t).camera.pitch} at ${t} s`);
});
