import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildTimeline, compileTour, eyeOf, packShotScript, parseShotScript, POSES_CURVE_M, sampleTimeline, unpackShotScript,
  type CameraState, type PoseRow, type PosesShot,
} from "../src/index.js";

const start: CameraState = { lng: 145.5, lat: 43.3, distance: 2000, pitch: 60, bearing: 0 };
const STEP = 0.05, H = 720;
const M = (40075016.68557849 / 360);

// A flight that turns, climbs and crosses north (bearing 359 to 1): 800 poses, 39.95 s.
const rows: PoseRow[] = Array.from({ length: 800 }, (_, k) => {
  const t = k * STEP;
  return [
    +(145.5 + 0.03 * t + 0.01 * Math.sin(t / 3)).toFixed(7), +(43.3 + 0.02 * Math.sin(t / 5)).toFixed(7), +(600 + 200 * Math.sin(t / 7)).toFixed(2),
    +(((350 + 12 * t) % 360).toFixed(3)), +(60 + 10 * Math.sin(t / 4)).toFixed(3),
  ];
});
const poses = { shots: [{ type: "poses", step_s: STEP, eyes: rows }] };
const eyes = { shots: rows.map(([lng, lat, alt, bearing, pitch]) => {
  const eye = { lng, lat, alt, bearing, pitch };
  return { type: "eye", from: eye, to: eye, duration_s: STEP }; // `from` too, or each shot would fly in from the one before
}) };
const timelineOf = (script: unknown) => buildTimeline(parseShotScript(script).shots, start, H, () => 0);

const apart = (a: CameraState, b: CameraState): { metres: number; degrees: number } => {
  const p = eyeOf(a), q = eyeOf(b);
  return {
    metres: Math.hypot((p.lng - q.lng) * M * Math.cos((p.lat * Math.PI) / 180), (p.lat - q.lat) * M, p.alt - q.alt),
    degrees: Math.max(Math.abs(((p.bearing - q.bearing + 540) % 360) - 180), Math.abs(p.pitch - q.pitch)),
  };
};

test("poses: the camera at each step is the eye's, within 0.01 m and 0.01 degrees", () => {
  const a = timelineOf(poses), b = timelineOf(eyes);
  assert.ok(Math.abs(a.duration - 799 * STEP) < 1e-9);
  for (let k = 0; k < 800; k++) {
    // The eye script is read just inside its k-th shot (the sum of its durations is not exactly k * STEP).
    const d = apart(sampleTimeline(a, k * STEP).camera, sampleTimeline(b, k * STEP + 1e-7).camera);
    assert.ok(d.metres <= 0.01 && d.degrees <= 0.01, `step ${k}: ${d.metres} m, ${d.degrees} degrees`);
  }
});

test("poses: between the steps a curve, never more than 1 m from the straight line, also round a sharp turn", () => {
  const sharp: PoseRow[] = [[145.5, 43.3, 500, 0, 60], [145.51, 43.3, 500, 90, 60], [145.51, 43.31, 500, 180, 60], [145.5, 43.31, 500, 270, 60]];
  for (const list of [rows, sharp]) {
    const t = timelineOf({ shots: [{ type: "poses", step_s: STEP, eyes: list }] });
    let curved = 0;
    for (let k = 0; k < list.length - 1; k++) for (const s of [0.25, 0.5, 0.75]) {
      const e = eyeOf(sampleTimeline(t, (k + s) * STEP).camera), p = list[k]!, q = list[k + 1]!;
      const metres = Math.hypot((e.lng - (p[0] + (q[0] - p[0]) * s)) * M * Math.cos((p[1] * Math.PI) / 180), (e.lat - (p[1] + (q[1] - p[1]) * s)) * M, e.alt - (p[2] + (q[2] - p[2]) * s));
      assert.ok(metres <= POSES_CURVE_M, `step ${k} + ${s}: ${metres} m off the line`);
      curved = Math.max(curved, metres);
    }
    assert.ok(curved > 0.001, "it is a curve, not the line");
  }
});

test("poses: the bearing crosses north the short way, and the speed does not break at a step", () => {
  const t = timelineOf({ shots: [{ type: "poses", step_s: 1, eyes: [[145.5, 43.3, 500, 358, 60], [145.501, 43.3, 500, 2, 60]] }] });
  assert.ok(Math.abs(((eyeOf(sampleTimeline(t, 0.5).camera).bearing + 540) % 360) - 180) < 1e-6);
  const a = timelineOf(poses), at = (s: number) => eyeOf(sampleTimeline(a, s).camera).lng;
  const before = (at(10) - at(10 - 1e-4)) / 1e-4, after = (at(10 + 1e-4) - at(10)) / 1e-4;
  assert.ok(Math.abs(before - after) <= 0.01 * Math.abs(before), `${before} then ${after}`);
});

test("poses: much smaller than the same flight as eyes, plain and packed; packing keeps the poses", () => {
  const plain = JSON.stringify(poses).length, list = JSON.stringify({ shots: eyes.shots.map(({ from: _from, ...shot }) => shot) }).length, /* the shortest eye list */ packed = JSON.stringify(packShotScript(poses)).length;
  assert.ok(plain <= 0.5 * list, `${plain} against ${list}`);
  assert.ok(packed <= 0.25 * list, `${packed} against ${list}`);
  const back = parseShotScript(packShotScript(poses)).shots[0] as PosesShot;
  assert.equal(back.eyes.length, rows.length);
  assert.deepEqual(parseShotScript(unpackShotScript(packShotScript(poses))).shots[0], back);
  const d = timelineOf(packShotScript(poses)), e = timelineOf(poses);
  for (let k = 0; k < 800; k++) {
    const gap = apart(sampleTimeline(d, k * STEP).camera, sampleTimeline(e, k * STEP).camera);
    assert.ok(gap.metres <= 0.01 && gap.degrees <= 0.01, `step ${k}: ${gap.metres} m, ${gap.degrees} degrees`);
  }
});

test("poses: what cannot be played is refused, and compileTour takes the script", () => {
  const bad = (shot: object) => () => parseShotScript({ shots: [{ type: "poses", step_s: 0.05, eyes: rows.slice(0, 3), ...shot }] });
  assert.throws(bad({ step_s: 0 }), /step_s/);
  assert.throws(bad({ eyes: rows.slice(0, 1) }), /at least two/);
  assert.throws(bad({ eyes: [rows[0], [1, 2, 3, 4]] }), /eye 2/);
  assert.throws(bad({ eyes: [rows[0], [145, 43, 500, 0, 86]] }), /pitch/);
  assert.throws(bad({ duration_s: 9 }), /leave it out/);
  assert.equal(parseShotScript({ shots: [{ type: "poses", step_s: 0.05, eyes: rows.slice(0, 3), easing: "easeInOut" }] }).warnings.length, 1);
  const tour = compileTour(poses, { viewport: { width: 1280, height: 720 }, world: { ground: () => 0 } });
  const check = tour.check();
  assert.ok(Math.abs(tour.duration - 39.95) < 1e-9);
  assert.equal(check.flight.cuts.length, 0);
});
