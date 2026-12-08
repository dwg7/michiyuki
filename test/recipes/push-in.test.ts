import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, moved, planOf, starts, tourOf } from "./helpers.js";

test("push-in: wide hold, one dolly in, a hold where it lands", () => {
  assert.deepEqual(planOf("push-in").beats.map((b) => b.motion.type), ["hold", "dolly", "hold"]);
  const [wide, push, landed] = tourOf("push-in").reports;
  // One axis moves: the camera comes along its view axis. The bearing and the pitch of the wide hold are kept to the landing.
  assert.equal(push!.bearing, wide!.bearing);
  assert.equal(landed!.bearing, wide!.bearing);
  assert.equal(push!.pitch, wide!.pitch);
  // It comes closer, by a clear margin (less than a quarter of the range is not seen), and the landing holds where it ended.
  assert.ok(push!.range_m < wide!.range_m * 0.75, `range ${wide!.range_m} -> ${push!.range_m}`);
  assert.equal(landed!.range_m, push!.range_m);
  // The compiler plans the dolly's seconds from the ground-flow limit; the recipe asks for none.
  assert.ok(push!.duration_s! >= 2 && push!.duration_s! <= 15, `the push lasts ${push!.duration_s} s`);
});

test("push-in: the arrival is slowed, and nothing jumps or turns", () => {
  const tour = tourOf("push-in");
  assertClean(tour);
  const [, pushStart, pushEnd] = starts(tour) as [number, number, number];
  const mid = (pushEnd - pushStart) / 2;
  assert.ok(moved(tour, pushEnd - 1, pushEnd) < moved(tour, pushStart + mid - 0.5, pushStart + mid + 0.5), "the camera slows into the landing");
});
