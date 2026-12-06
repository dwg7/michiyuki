import assert from "node:assert/strict";
import { test } from "node:test";

import { buildTimeline, cameraOfMapView, compileTour, parseShotScript, sampleTimeline, type CameraState, type DirectorPlan } from "../src/index.js";

const M = 111320;
const eye = (lng: number, lat: number, alt = 100) => ({ lng, lat, alt, bearing: 0, pitch: 60 });
const shots = (join?: number) => ({ shots: [
  { type: "eye", from: eye(10, 50), to: eye(10.001, 50), duration_s: 6, easing: "easeInOut" },
  { type: "eye", from: eye(10.004, 50.001), to: eye(10.006, 50.001), duration_s: 6, easing: "easeInOut", ...(join !== undefined ? { join_s: join } : {}) },
] });
const start = cameraOfMapView({ lng: 10, lat: 50, zoom: 16, bearing: 0, pitch: 60 }, 800);
const timelineOf = (join?: number) => buildTimeline(parseShotScript(shots(join)).shots, start, 800);
/** Where the camera stands, in metres east and north of (10, 50), and its height. */
const stand = (c: CameraState): [number, number, number] => {
  const out = c.distance * Math.sin((c.pitch * Math.PI) / 180);
  return [(c.lng - 10) * M * Math.cos((50 * Math.PI) / 180) - out * Math.sin((c.bearing * Math.PI) / 180), (c.lat - 50) * M - out * Math.cos((c.bearing * Math.PI) / 180), (c.elevation ?? 0) + c.distance * Math.cos((c.pitch * Math.PI) / 180)];
};
const dist = (a: number[], b: number[]): number => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
const place = (tl: ReturnType<typeof timelineOf>, t: number): [number, number, number] => stand(sampleTimeline(tl, t).camera);

test("without join_s two shots that do not meet jump at the joint; with it the camera flies through", () => {
  const plain = timelineOf();
  assert.ok(dist(place(plain, 5.999), place(plain, 6.001)) > 100, "a cut of hundreds of metres");
  const joined = timelineOf(4);
  let worst = 0, last = place(joined, 3.9);
  for (let t = 3.91; t <= 8.1; t += 0.01) { const p = place(joined, t); worst = Math.max(worst, dist(last, p)); last = p; }
  assert.ok(worst < 2, `no step above 2 m in 0.01 s over the joint (${worst.toFixed(2)})`);
});

test("a smooth joint keeps the position and the speed where the window begins and ends", () => {
  const joined = timelineOf(4), plain = timelineOf();
  for (const t of [4, 8]) {                 // the window is 4 to 8 s: 2 s either side of the joint at 6 s
    const here = place(joined, t), raw = place(plain, t);
    assert.ok(dist(here, raw) < 0.5, `the same place as the shots at the window's edge ${t} (${dist(here, raw).toFixed(2)} m)`);
    const speed = (tl: ReturnType<typeof timelineOf>, d: number): number => dist(place(tl, t - d), place(tl, t + d)) / (2 * d);
    assert.ok(Math.abs(speed(joined, 0.005) - speed(plain, 0.005)) < 0.05 * Math.max(speed(plain, 0.005), 0.1) + 0.02, `the speed carries over at ${t}`);
  }
});

test("a window is limited to half of each shot, the first shot has no joint, and a plan's timing.join_s reaches the shot", () => {
  const wide = timelineOf(100);
  assert.ok(wide.joints![0]!.from >= 0 && wide.joints![0]!.to <= 12, "within the two shots");
  assert.throws(() => parseShotScript({ shots: [{ type: "hold", duration_s: 3, join_s: -1, look_at: { lng: 10, lat: 50 }, camera: { range_m: 500 } }] }), /join_s must be positive/);
  const plan = { title: "t", subjects: { s: { name: "s", footprint: [[10, 50], [10.01, 50], [10.01, 50.006], [10, 50.006]] } },
    beats: [{ purpose: "a", subject: "s", framing: { fill: 0.8, from: { bearing_deg: 0 } }, motion: { type: "hold" }, timing: { duration_s: 5 } },
      { purpose: "b", subject: "s", framing: { fill: 1.2 }, motion: { type: "dolly" }, timing: { join_s: 2 } }] };
  const tour = compileTour(plan as unknown as DirectorPlan, { viewport: { width: 1280, height: 800 } });
  assert.equal((tour.script.shots[1] as { join_s?: number }).join_s, 2);
  assert.equal((tour.script.shots[0] as { join_s?: number }).join_s, undefined);
});
