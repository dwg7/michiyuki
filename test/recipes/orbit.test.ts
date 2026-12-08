import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, planOf, starts, tourOf } from "./helpers.js";

const turn = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;

test("orbit: a hold, then round the subject by the sweep, the look-at point and the distance kept", () => {
  assert.deepEqual(planOf("orbit").beats.map((b) => b.motion.type), ["hold", "orbit"]);
  const tour = tourOf("orbit");
  const [, from, to] = starts(tour) as [number, number, number];
  const orbit = tour.reports[1]!;
  assert.equal(orbit.sweep_deg, 90);
  // A quarter round at this radius (1338 m): at the default pace the compiler's acceleration makes it 88 s; at pace 6 it is 14.6 s, turning
  // 10.3 degrees per second, under the comfort limit.
  assert.ok(orbit.duration_s! >= 10 && orbit.duration_s! <= 20, `the orbit lasts ${orbit.duration_s} s`);

  const a = tour.sample(from).camera, b = tour.sample(to - 1e-6).camera;
  assert.ok(Math.abs(Math.abs(turn(a.bearing, b.bearing)) - 90) < 1, `bearing ${a.bearing} -> ${b.bearing}`);
  // The subject stays where it is on the screen: look-at point, distance and pitch hold all the way round.
  for (let t = from; t < to; t += 0.5) {
    const c = tour.sample(t).camera;
    assert.ok(Math.abs(c.lng - a.lng) < 1e-5 && Math.abs(c.lat - a.lat) < 1e-5, `look-at moved at ${t} s`);
    assert.ok(Math.abs(c.distance / a.distance - 1) < 0.05, `distance ${c.distance} at ${t} s`);
    assert.ok(Math.abs(c.pitch - a.pitch) < 1, `pitch ${c.pitch} at ${t} s`);
  }
});

test("orbit: the turn stays under the comfort limit, and nothing jumps", () => {
  const tour = tourOf("orbit");
  assertClean(tour);
  const { shots } = tour.check().flight;
  assert.ok(shots.find((s) => s.shot === 1)!.maxBearingRate <= 15);
});
