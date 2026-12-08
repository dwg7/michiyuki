import assert from "node:assert/strict";
import { test } from "node:test";

import { assertClean, planOf, tourOf } from "./helpers.js";

const RAD = Math.PI / 180;
/** Metres east and north of `from`. */
const offset = (from: [number, number], to: { lng: number; lat: number }): [number, number] =>
  [(to.lng - from[0]) * 111_320 * Math.cos(from[1] * RAD), (to.lat - from[1]) * 111_000];
/** The angle between two bearings, degrees, the short way round. */
const apart = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);

test("tracking: the gaze runs the whole line, from its first point to its last, forward only", () => {
  const plan = planOf("tracking");
  assert.deepEqual(plan.beats.map((b) => b.motion.type), ["follow"]);
  const line = Object.values(plan.lines!)[0]!.path;
  const first = line[0]!, last = line.at(-1)!;
  const tour = tourOf("tracking");
  const start = tour.sample(0).camera, end = tour.sample(tour.duration).camera;
  const gap = (c: { lng: number; lat: number }, p: readonly [number, number] | readonly [number, number, number]): number => Math.hypot(...offset([p[0], p[1]], c));
  assert.ok(gap(start, first) < 5, `starts ${gap(start, first)} m from the first point`);
  assert.ok(gap(end, last) < 5, `ends ${gap(end, last)} m from the last point`);
  // Forward along the line (its chord): the gaze never goes back.
  const [ce, cn] = offset([first[0], first[1]], { lng: last[0], lat: last[1] });
  const chord = Math.hypot(ce, cn);
  let progress = -Infinity;
  for (let t = 0; t <= tour.duration; t += 0.25) {
    const [e, n] = offset([first[0], first[1]], tour.sample(t).camera);
    const along = (e * ce + n * cn) / chord;
    assert.ok(along >= progress - 0.5, `the gaze went back at ${t} s`);
    progress = along;
  }
  // 1.2 km from rest to rest: the camera accelerates and brakes, so it takes 44 s, not the 21 s that 60 m/s alone would give.
  assert.ok(tour.duration >= 30 && tour.duration <= 60, `${tour.duration} s`);
});

test("tracking: the camera heads the way the line runs, within the speed asked, nothing turns past the limit", () => {
  const plan = planOf("tracking");
  const line = Object.values(plan.lines!)[0]!.path;
  const [ce, cn] = offset([line[0]![0], line[0]![1]], { lng: line.at(-1)![0], lat: line.at(-1)![1] });
  const chordBearing = ((Math.atan2(ce, cn) / RAD) + 360) % 360;
  const tour = tourOf("tracking");
  assertClean(tour);
  const speed = (plan.beats[0]!.motion as { speed_mps: number }).speed_mps;
  assert.ok(tour.check().flight.shots.find((s) => s.shot === 0)!.maxSpeed <= speed * 1.05);
  // The line bends by less than 15 degrees: the camera looks the way the chord runs, give or take 25.
  for (let t = 1; t < tour.duration; t += 0.5) {
    const b = tour.sample(t).camera.bearing;
    assert.ok(apart(b, chordBearing) < 25, `bearing ${b} against the line's ${chordBearing.toFixed(0)} at ${t} s`);
  }
});
