import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, place, planOf, starts, tourOf } from "./helpers.js";

/** The bearing steps between samples, the short way round: they add up to the turn, which `turn(start, end)` loses at 360. */
const step = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;

test("orbit-360: a hold, then once round the subject, back to where it began", () => {
  assert.deepEqual(planOf("orbit-360").beats.map((b) => b.motion.type), ["hold", "orbit"]);
  const tour = tourOf("orbit-360");
  const [, from, to] = starts(tour) as [number, number, number];
  assert.equal(tour.reports[1]!.sweep_deg, 360);
  const a = tour.sample(from).camera;
  let turned = 0, last = a.bearing;
  for (let t = from; t <= to; t += 0.25) {
    const c = tour.sample(Math.min(t, to - 1e-6)).camera;
    turned += step(last, c.bearing);
    last = c.bearing;
    // The subject stays where it is on the screen; the distance and the pitch hold all the way round.
    assert.ok(Math.abs(c.lng - a.lng) < 1e-5 && Math.abs(c.lat - a.lat) < 1e-5, `look-at moved at ${t} s`);
    assert.ok(Math.abs(c.distance / a.distance - 1) < 0.03, `distance ${c.distance} at ${t} s`);
    assert.ok(Math.abs(c.pitch - a.pitch) < 1, `pitch ${c.pitch} at ${t} s`);
  }
  assert.ok(Math.abs(turned - 360) < 2, `it turned ${turned} degrees`);
  assert.ok(Math.abs(step(a.bearing, last)) < 1, "it ends facing the way it began");
  assert.ok(Math.abs(place(tour, to - 1e-6).e - place(tour, from).e) < 0.01 * a.distance, "and standing where it began");
});

test("orbit-360: the turn stays under the comfort limit, and a whole turn takes a while", () => {
  const tour = tourOf("orbit-360");
  assertClean(tour);
  const orbit = tour.reports[1]!;
  assert.ok(orbit.duration_s! >= 20 && orbit.duration_s! <= 60, `the orbit lasts ${orbit.duration_s} s`);
});
