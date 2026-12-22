import assert from "node:assert/strict";
import { test } from "node:test";

import { flightStats, sampleFlight } from "../src/index.js";
import { buildTimeline, cameraOfMapView, parseShotScript } from "../src/index.js";
import { arcAt, arcLengths, roundCorners, segmentAt, speedProfile, type TrackMotion } from "../src/index.js";

const M: TrackMotion = { cruise: 40, lateralAccel: 4, accel: 2, headingRate: 15, radius: 40, timeScale: 1, window: 25 };

test("E031 roundCorners: a right angle becomes a curve that starts and ends `radius` before and after it; straight ends stay", () => {
  const { xy } = roundCorners([[0, 0], [200, 0], [200, 200]], [0, 0, 0], 40);
  assert.deepEqual(xy[0], [0, 0]);
  assert.deepEqual(xy[xy.length - 1], [200, 200]);
  assert.deepEqual(xy[1], [160, 0]);
  assert.deepEqual(xy[9], [200, 40]);
  assert.ok(Math.abs(arcLengths(xy)[xy.length - 1]! - 400) > 1, "shorter than the corner");
});

test("segmentAt finds the same segment as a walk from the start, on sorted arc lengths with ties and ends", () => {
  const walk = (arc: readonly number[], c: number): number => {
    let i = 1;
    while (i < arc.length - 1 && arc[i]! < c) i++;
    return i;
  };
  const arcs: number[][] = [
    [0, 10, 20, 30],
    [0, 10, 10, 10, 20],
    [0, 0, 5],
    [0, 7],
    Array.from({ length: 1000 }, (_, i) => i * 3),
  ];
  for (const arc of arcs) for (let c = -5; c <= (arc[arc.length - 1]! + 5); c += 2.5)
    assert.equal(segmentAt(arc, c), walk(arc, c), `arc of ${arc.length}, c=${c}`);
});

test("E031 speedProfile: cruise on the straight, slower in the turn, from rest to rest, never faster than accel allows", () => {
  const { xy } = roundCorners([[0, 0], [1000, 0], [1000, 1000]], [0, 0, 0], 40);
  const len = arcLengths(xy)[xy.length - 1]!;
  const p = speedProfile(xy, 0, len, M);
  const v = p.s.slice(1).map((s, i) => (s - p.s[i]!) / (p.t[i + 1]! - p.t[i]!));
  assert.ok(Math.max(...v) <= M.cruise + 1e-6);
  assert.ok(Math.max(...v) > 39, "reaches cruise on a 1 km straight");
  const turn = v[Math.round(v.length / 2)]!;
  assert.ok(turn < 20, `slower in the 40 m curve: ${turn.toFixed(1)} m/s`);
  // Away from the two ends (where segment means from rest distort a finite difference), the change of speed stays near `accel`.
  for (let i = 4; i < v.length - 4; i++) assert.ok(Math.abs(v[i]! - v[i - 1]!) / (p.t[i + 1]! - p.t[i]!) <= M.accel * 1.6, `acceleration bounded at ${i}`);
  assert.equal(arcAt(p, 0), 0);
  assert.equal(arcAt(p, p.t[p.t.length - 1]! + 5), len);
});

test("E031 a track with motion gets its duration from the plan and turns gently; look_at keeps the camera on a point", () => {
  const path = [[129.72, 33.17], [129.73, 33.17], [129.73, 33.18]];
  const plain = parseShotScript({ shots: [{ type: "track", duration_s: 20, path, offset_m: 60, alt_m: 80, lead_m: 120 }] });
  const planned = parseShotScript({ shots: [{ type: "track", path, offset_m: 60, alt_m: 80, lead_m: 120, motion: {} }] });
  assert.ok(planned.shots[0]!.duration_s > 30, `${planned.shots[0]!.duration_s} s`);
  const start = cameraOfMapView({ lng: 129.72, lat: 33.17, zoom: 16, pitch: 60, bearing: 0 }, 800);
  const rate = (s: typeof plain) => flightStats(sampleFlight(buildTimeline(s.shots, start, 800), 0.1)).shots.find((r) => r.shot === 0)!.maxBearingRate;
  assert.ok(rate(planned) < rate(plain), `${rate(planned).toFixed(1)} < ${rate(plain).toFixed(1)} deg/s`);
  assert.ok(rate(planned) <= 16, "about the 15 deg/s limit");
  // A near point (within the pitch limit's reach): the centre is the point itself.
  const near = { lng: 129.7255, lat: 33.1705 };
  const poi = parseShotScript({ shots: [{ type: "track", path, offset_m: 60, alt_m: 800, motion: {}, look_at: near }] });
  const tl = buildTimeline(poi.shots, start, 800);
  for (const u of [0.1, 0.9]) {
    const c = tl.segments[0]!.at(u);
    assert.ok(Math.abs(c.lng - near.lng) < 1e-9 && Math.abs(c.lat - near.lat) < 1e-9, "looking at the point");
  }
  assert.ok(planned.warnings.length === 0);
  // Playback rate: the same flight in half the seconds, passing the same places at the same fraction of the shot.
  const fast = parseShotScript({ shots: [{ type: "track", path, offset_m: 60, alt_m: 80, lead_m: 120, motion: { time_scale: 2 } }] });
  assert.ok(Math.abs(fast.shots[0]!.duration_s * 2 - planned.shots[0]!.duration_s) < 1e-9);
  const at = (s: typeof plain, u: number) => buildTimeline(s.shots, start, 800).segments[0]!.at(u);
  for (const u of [0.25, 0.5, 0.75]) assert.ok(Math.abs(at(fast, u).lng - at(planned, u).lng) < 1e-12 && Math.abs(at(fast, u).lat - at(planned, u).lat) < 1e-12);
  assert.ok(rate(fast) > 1.8 * rate(planned), "turn rates seen on screen scale with the rate");
  assert.match(parseShotScript({ shots: [{ type: "track", duration_s: 5, path, alt_m: 80, motion: {} }] }).warnings[0]!, /from its plan/);
});

test("E032 a far point of interest: the view turns toward it, the pitch stays under the limit, the point stays in the upper frame, the camera rises only as needed", () => {
  const path = [[129.72, 33.17], [129.73, 33.17], [129.73, 33.18]];
  const far = { lng: 129.70, lat: 33.17 }; // 1 to 3 km away, the camera 80 m up: unlimited, the view would be almost level
  const start = cameraOfMapView({ lng: 129.72, lat: 33.17, zoom: 16, pitch: 60, bearing: 0 }, 800);
  const kx = 6378137 * (Math.PI / 180) * Math.cos(33.17 * (Math.PI / 180)), ky = 6378137 * (Math.PI / 180);
  for (const [extra, limit, place] of [[{}, 70, 0.9], [{ max_pitch_deg: 65, frame_place: 0.6 }, 65, 0.6], [{ max_pitch_deg: 50 }, 50, 0.9]] as const) {
    const s = parseShotScript({ shots: [{ type: "track", path, offset_m: 60, alt_m: 80, motion: {}, look_at: far, ...extra }] });
    assert.equal(s.warnings.length, 0);
    const tl = buildTimeline(s.shots, start, 800);
    for (const u of [0, 0.3, 0.6, 1]) {
      const c = tl.segments[0]!.at(u);
      assert.ok(c.pitch <= limit + 1e-9, `pitch ${c.pitch.toFixed(1)} <= ${limit}`);
      // Camera place, then the direction to the point: on the bearing, and inside the vertical field of view (36.87 degrees).
      const h = c.distance * Math.sin(c.pitch * (Math.PI / 180)), v = c.distance * Math.cos(c.pitch * (Math.PI / 180));
      const ce = (c.lng - far.lng) * kx - h * Math.sin(c.bearing * (Math.PI / 180)), cn = (c.lat - far.lat) * ky - h * Math.cos(c.bearing * (Math.PI / 180));
      const toPoint = Math.atan2(-ce, -cn) / (Math.PI / 180);
      assert.ok(Math.abs(((toPoint - c.bearing + 540) % 360) - 180) < 0.01, "the bearing is toward the point");
      const fromNadir = Math.atan2(Math.hypot(ce, cn), v) / (Math.PI / 180);
      assert.ok(fromNadir > c.pitch && fromNadir <= c.pitch + place * 36.87 / 2 + 1e-6, `the point ${fromNadir.toFixed(1)} deg from straight down, inside the frame`);
      assert.ok(v >= 80 - 1e-6, "never below alt_m");
      if (fromNadir < c.pitch + place * 36.87 / 2 - 1e-3) assert.ok(Math.abs(v - 80) < 1e-6, "raised only when the point would leave its place");
    }
  }
  assert.match(parseShotScript({ shots: [{ type: "track", duration_s: 10, path, alt_m: 80, max_pitch_deg: 60 }] }).warnings[0]!, /look_at only/);
  assert.throws(() => parseShotScript({ shots: [{ type: "track", duration_s: 10, path, alt_m: 80, look_at: far, max_pitch_deg: 90 }] }), /between 0 and 90/);
});

test("motion.window_m: a street corner is slowed for its own radius, and the default stays 25 m", () => {
  const d = 100 / (6378137 * (Math.PI / 180)); // 100 m in degrees at the equator
  const path = [[0, 0, 0], [0, d, 0], [d, d, 0]];
  const motion = { cruise_mps: 22, accel_mps2: 3.5, lateral_accel_mps2: 2, heading_dps: 30, round_m: 3 };
  const slowest = (extra: object): number => {
    const shot = parseShotScript({ shots: [{ type: "track", path, alt_m: 2.5, lead_m: 25, motion: { ...motion, ...extra } }] }).shots[0]!;
    const { t, s } = (shot as { timing: { t: number[]; s: number[] } }).timing;
    let v = Infinity;
    for (let i = 1; i < t.length; i++) if (s[i]! > 80 && s[i]! < 120) v = Math.min(v, (s[i]! - s[i - 1]!) / (t[i]! - t[i - 1]!));
    return v;
  };
  assert.equal(slowest({}), slowest({ window_m: 25 }));
  assert.ok(slowest({}) > 5, `${slowest({}).toFixed(1)} m/s with the default`);
  assert.ok(slowest({ window_m: 3 }) < 3.5, `${slowest({ window_m: 3 }).toFixed(1)} m/s with window_m 3`);
  assert.throws(() => parseShotScript({ shots: [{ type: "track", path, alt_m: 2.5, motion: { window_m: 0 } }] }), /positive/);
});

test("speeds change evenly between samples: a start from rest has no steps of speed", () => {
  const p = speedProfile([[0, 0], [100, 0]], 0, 100, { ...M, accel: 2 });
  let prev = 0, worst = 0;
  for (let t = 0.1; t <= p.t[p.t.length - 1]!; t += 0.1) {
    const v = (arcAt(p, t) - arcAt(p, t - 0.1)) / 0.1;
    worst = Math.max(worst, Math.abs(v - prev) / 0.1);
    prev = v;
  }
  assert.ok(worst <= 2.01, `${worst.toFixed(2)} m/s² for a limit of 2`);
});

test("gaze_dps: a U-turn's gaze turns no faster than the limit; without the key the plan is as before", () => {
  const d = 1 / (6378137 * (Math.PI / 180)); // a metre in degrees at the equator
  const path = [[0, 0], [0, 600 * d], [60 * d, 600 * d], [60 * d, 0]];
  const rate = (extra: object): { rate: number; duration: number } => {
    const shots = parseShotScript({ shots: [{ type: "track", path, alt_m: 300, lead_m: 200, level_gaze: true, motion: { cruise_mps: 30, heading_dps: 30, lateral_accel_mps2: 3, accel_mps2: 2.5, round_m: 0, ...extra } }] }).shots;
    const tl = buildTimeline(shots, cameraOfMapView({ lng: 0, lat: 0, zoom: 15, pitch: 30, bearing: 0 }, 800), 800);
    return { rate: flightStats(sampleFlight(tl, 0.1)).shots.find((s) => s.shot === -1)!.maxBearingRate, duration: tl.duration };
  };
  const free = rate({}), held = rate({ gaze_dps: 15 });
  assert.ok(free.rate > 30, `${free.rate.toFixed(1)} deg/s without the limit`);
  assert.ok(held.rate <= 16.5, `${held.rate.toFixed(1)} deg/s with it`);
  assert.ok(held.duration > free.duration);
});
