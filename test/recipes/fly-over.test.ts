import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, planOf, standing, starts, tourOf } from "./helpers.js";

const centre = (ring: Array<[number, number]>): [number, number] => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
const offset = (from: [number, number], to: [number, number]): [number, number] => [(to[0] - from[0]) * 111_320 * Math.cos((from[1] * Math.PI) / 180), (to[1] - from[1]) * 111_000];

test("fly-over: round one subject, across to a second, round that one", () => {
  const plan = planOf("fly-over");
  assert.deepEqual(plan.beats.map((b) => b.motion.type), ["orbit", "travel", "orbit"]);
  const [a, b] = [plan.beats[0]!.subject, plan.beats[2]!.subject].map((n) => centre(plan.subjects[n] ? plan.subjects[n]!.footprint as Array<[number, number]> : Object.values(plan.subjects).find((s) => s.name === n)!.footprint as Array<[number, number]>));
  const tour = tourOf("fly-over");
  const [, leave, arrive] = starts(tour) as [number, number, number, number];
  // The gaze starts on the first subject and ends on the second.
  const look = (t: number): [number, number] => { const c = tour.sample(t).camera; return [c.lng, c.lat]; };
  const gap = (p: [number, number], q: [number, number]): number => Math.hypot(...offset(p, q));
  assert.ok(gap(look(0), a!) < 10, `starts ${gap(look(0), a!)} m from the first subject`);
  assert.ok(gap(look(tour.duration), b!) < 10, `ends ${gap(look(tour.duration), b!)} m from the second`);
  // On the way the camera comes nearer to the second subject, never drawing away by more than 30 m.
  const origin = look(0);
  const target = offset(origin, b!);
  const toward = (t: number): number => { const p = standing(tour, t); return Math.hypot(p.e - target[0], p.n - target[1]); };
  let nearest = toward(leave);
  for (let t = leave; t <= arrive; t += 0.5) { const d = toward(t); assert.ok(d <= nearest + 30, `it drew away at ${t} s`); nearest = Math.min(nearest, d); }
  assert.ok(toward(arrive) < 0.6 * toward(leave), `${toward(leave)} m -> ${toward(arrive)} m from the second subject`);
});

test("fly-over: clear of the ground, under the turn limit, nothing jumps", () => {
  const tour = tourOf("fly-over");
  // The pitch snaps 2.5 degrees where the first orbit hands over to the travel (the camera itself does not move).
  assertClean(tour, { pitchSnaps: [1] });
  const lint = tour.check().lint!;
  const lowest = Math.min(...lint.frames.map((f) => f.clearance ?? Infinity));
  assert.ok(lowest >= 90, `the lowest it flies is ${lowest} m over the ground`);
  assert.ok(tour.duration >= 40 && tour.duration <= 120, `${tour.duration} s`);
});
