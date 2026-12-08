import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, moved, planOf, starts, tourOf } from "./helpers.js";

test("pull-back: a close hold, then one dolly out along the view axis", () => {
  assert.deepEqual(planOf("pull-back").beats.map((b) => b.motion.type), ["hold", "dolly"]);
  const tour = tourOf("pull-back");
  const [close, out] = tour.reports as [typeof tour.reports[0], typeof tour.reports[0]];
  // Only the distance changes: the bearing and the pitch stay. It goes out by a clear margin (at least twice the range).
  assert.equal(out.bearing, close.bearing);
  assert.equal(out.pitch, close.pitch);
  assert.ok(out.range_m >= 2 * close.range_m, `range ${close.range_m} -> ${out.range_m}`);
  // The look-at point stays too, and the distance only grows.
  const a = tour.sample(0).camera;
  let d = a.distance;
  for (let t = 0; t <= tour.duration; t += 0.25) {
    const c = tour.sample(t).camera;
    assert.ok(Math.abs(c.lng - a.lng) < 1e-5 && Math.abs(c.lat - a.lat) < 1e-5, `look-at moved at ${t} s`);
    assert.ok(c.distance >= d - 1e-6, `it came closer at ${t} s`);
    d = c.distance;
  }
  assert.ok(out.duration_s! >= 5 && out.duration_s! <= 20, `the pull lasts ${out.duration_s} s`);
});

test("pull-back: it eases in and out, and nothing jumps or turns", () => {
  const tour = tourOf("pull-back");
  assertClean(tour);
  const [, start, end] = starts(tour) as [number, number, number];
  const mid = (end - start) / 2;
  const middle = moved(tour, start + mid - 0.5, start + mid + 0.5);
  assert.ok(moved(tour, start, start + 1) < middle, "it starts slower than its middle");
  assert.ok(moved(tour, end - 1, end) < middle, "it ends slower than its middle");
});
