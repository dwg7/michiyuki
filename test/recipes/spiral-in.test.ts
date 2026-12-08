import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, place, planOf, starts, tourOf } from "./helpers.js";

const turn = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;

test("spiral-in: a wide hold, then round the subject by half a turn while closing in at one height", () => {
  assert.deepEqual(planOf("spiral-in").beats.map((b) => b.motion.type), ["hold", "orbit"]);
  const tour = tourOf("spiral-in");
  const [, from, to] = starts(tour) as [number, number, number];
  const orbit = tour.reports[1]!;
  assert.equal(orbit.sweep_deg, 180);
  const a = tour.sample(from).camera, b = tour.sample(to - 1e-6).camera;
  assert.ok(Math.abs(Math.abs(turn(a.bearing, b.bearing)) - 180) < 1, `bearing ${a.bearing} -> ${b.bearing}`);
  // The look-at point stays; the distance falls by a third or more, never rising on the way; the height stays within 3%.
  assert.ok(b.distance < 0.7 * a.distance, `distance ${a.distance} -> ${b.distance}`);
  const h0 = place(tour, from).up;
  let d = a.distance;
  for (let t = from; t < to; t += 0.5) {
    const c = tour.sample(t).camera;
    assert.ok(Math.abs(c.lng - a.lng) < 1e-5 && Math.abs(c.lat - a.lat) < 1e-5, `look-at moved at ${t} s`);
    assert.ok(c.distance <= d + 1, `it drew away at ${t} s`);
    d = c.distance;
    assert.ok(Math.abs(place(tour, t).up / h0 - 1) < 0.03, `height ${place(tour, t).up} at ${t} s`);
  }
});

test("spiral-in: the turn stays under the comfort limit, and nothing jumps", () => {
  const tour = tourOf("spiral-in");
  assertClean(tour);
  const orbit = tour.reports[1]!;
  assert.ok(orbit.duration_s! >= 10 && orbit.duration_s! <= 30, `the orbit lasts ${orbit.duration_s} s`);
});
