import assert from "node:assert/strict";
import { test } from "node:test";

import { compileTour, FOLLOW_MAX_GRADIENT, parseShotScript, reviseTour, TourError, type DirectorPlan } from "../src/index.js";

const DEG = Math.PI / 180;
const M_PER_DEG = 6378137 * DEG;
const viewport = { width: 1280, height: 800 };
/** About 8 km due north. */
const plan = (): DirectorPlan => ({
  title: "t", subjects: {},
  lines: { road: { name: "road", path: [[10, 50], [10, 50 + 8000 / M_PER_DEG]] } },
  beats: [{ purpose: "along the road", subject: "road", framing: { height_m: 200, pitch_deg: 60 }, motion: { type: "follow", line: "road" } }],
});
const north = (lat: number): number => (lat - 50) * M_PER_DEG;
/** The camera's metres north and its height above sea level. */
const eye = (c: { lat: number; distance: number; pitch: number; bearing: number; elevation?: number }): { n: number; up: number } =>
  ({ n: north(c.lat) - c.distance * Math.sin(c.pitch * DEG) * Math.cos(c.bearing * DEG), up: (c.elevation ?? 0) + c.distance * Math.cos(c.pitch * DEG) });

test("E057: a follow's gaze runs the whole line, at the framing's height and pitch", () => {
  const tour = compileTour(plan(), { viewport, world: { ground: () => 0 } });
  const lead = 200 * Math.tan(60 * DEG);
  const a = tour.sample(0).camera, b = tour.sample(tour.duration).camera;
  assert.ok(Math.abs(north(a.lat)) < 5, `starts at the line's start, ${north(a.lat)}`);
  assert.ok(Math.abs(north(b.lat) - 8000) < 5, `ends at its end, ${north(b.lat)}`);
  for (let t = 0; t <= tour.duration; t += tour.duration / 20) {
    const c = tour.sample(t).camera;
    assert.ok(Math.abs(c.pitch - 60) < 0.2 && Math.abs(eye(c).up - 200) < 1);
    assert.ok(Math.abs(north(c.lat) - eye(c).n - lead) < 2, "the camera behind on the line");
  }
  // 0.5 of 200 m is 100 m/s.
  const speed = (north(tour.sample(tour.duration / 2 + 0.5).camera.lat) - north(tour.sample(tour.duration / 2 - 0.5).camera.lat));
  assert.ok(Math.abs(speed - 100) < 1, `${speed}`);
  assert.equal(tour.reports[0]!.motion, "follow");
  assert.ok(Math.abs(tour.reports[0]!.length_m! - 8000) < 5);
});

test("E057: over a hill the camera stays at least its height over the ground to where it looks, climbing gently, the pitch held", () => {
  const ground = (_: number, lat: number): number => 150 * Math.exp(-(((north(lat) - 1800) / 150) ** 2));
  const tour = compileTour(plan(), { viewport, world: { ground } });
  let before: { n: number; up: number } | null = null;
  for (let t = 0; t <= tour.duration; t += 0.2) {
    const c = tour.sample(t).camera, e = eye(c);
    assert.ok(Math.abs(c.pitch - 60) < 0.2);
    for (let n = e.n; n <= north(c.lat); n += 20) assert.ok(e.up - ground(10, 50 + n / M_PER_DEG) > 199, `${e.up} at ${e.n}, ground at ${n}`);
    if (before && e.n - before.n > 1) assert.ok(Math.abs(e.up - before.up) / (e.n - before.n) <= FOLLOW_MAX_GRADIENT + 0.01);
    before = e;
  }
});

test("E057: speed_mps caps a follow, pace scales it, and words revise only its height and pace", () => {
  const p = plan();
  (p.beats[0]!.motion as { speed_mps?: number }).speed_mps = 40;
  const tour = compileTour(p, { viewport });
  const slow = reviseTour(p, [{ beat: 1, word: "slower" }, { beat: 1, word: "lower" }, { beat: 1, word: "closer" }], tour);
  assert.deepEqual(slow.changes.map((c) => c.field), ["timing.pace", "framing.height_m"]);
  assert.equal(slow.refused.length, 1);
  const q = structuredClone(p);
  q.beats[0]!.timing = { pace: 0.5 };
  assert.ok(compileTour(q, { viewport }).duration > tour.duration * 1.7);
});

test("E057: a follow without its line or height does not compile; level_gaze must be a boolean", () => {
  const p = plan();
  delete p.beats[0]!.framing;
  assert.throws(() => compileTour(p, { viewport }), (e) => e instanceof TourError && /height_m/.test(e.message));
  const q = plan();
  q.lines = {};
  assert.throws(() => compileTour(q, { viewport }), /unknown line/);
  const shot = { type: "track", path: [[10, 50], [10, 50.01]], offset_m: 0, alt_m: 10, lead_m: 5, duration_s: 1, level_gaze: 1 };
  assert.throws(() => parseShotScript({ shots: [shot] }), /level_gaze/);
});

/** A line due north through four points, 2 km apart. */
const places = (): DirectorPlan => ({
  title: "t", subjects: {},
  lines: { road: { name: "road", path: [0, 2000, 4000, 6000].map((m): [number, number] => [10, 50 + m / M_PER_DEG]) } },
  beats: [{ purpose: "past the places", subject: "road", framing: { height_m: 400, pitch_deg: 50 }, motion: { type: "follow", line: "road", framing_at: [{ point: 2, height_m: 200, pitch_deg: 65 }, { point: 3, height_m: 300 }] } }],
});

test("E058: a follow takes the framing given at a point as the gaze reaches it, the beat's elsewhere, the gaze only going forward", () => {
  const tour = compileTour(places(), { viewport, world: { ground: () => 0 } });
  const seen: Array<{ n: number; up: number; pitch: number }> = [];
  for (let t = 0; t <= tour.duration; t += 0.1) { const c = tour.sample(t).camera; seen.push({ n: north(c.lat), up: eye(c).up, pitch: c.pitch }); }
  const at = (n: number) => seen.reduce((a, b) => (Math.abs(b.n - n) < Math.abs(a.n - n) ? b : a));
  for (const [n, h, p] of [[0, 400, 50], [2000, 200, 65], [4000, 300, 50], [6000, 400, 50]] as const) {
    const v = at(n);
    assert.ok(Math.abs(v.n - n) < 10 && Math.abs(v.up - h) < 12 && Math.abs(v.pitch - p) < 1, `at ${n}: ${v.n.toFixed(0)} ${v.up.toFixed(0)} ${v.pitch.toFixed(1)}`);
  }
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i]!.n >= seen[i - 1]!.n - 0.01);
  assert.ok(Math.abs(seen.at(-1)!.n - 6000) < 10);
  assert.deepEqual(tour.reports[0]!.framed!.map((f) => [f.point, f.height_m, f.pitch_deg]), [[1, 400, 50], [2, 200, 65], [3, 300, 50], [4, 400, 50]]);
});

test("E058: a framing that changes too fast, or names no point of the line, does not compile; heights along the line are revised too", () => {
  const p = places();
  const m = p.beats[0]!.motion as { framing_at: Array<{ point: number; height_m?: number; pitch_deg?: number }> };
  const tour = compileTour(p, { viewport });
  const lower = reviseTour(p, [{ beat: 1, word: "lower" }], tour);
  assert.deepEqual(lower.changes.map((c) => c.field), ["motion.framing_at[0].height_m", "motion.framing_at[1].height_m", "framing.height_m"]);
  m.framing_at = [{ point: 2, height_m: 2000, pitch_deg: 80 }];
  assert.throws(() => compileTour(p, { viewport }), /changes too fast between points/);
  m.framing_at = [{ point: 5, height_m: 200 }];
  assert.throws(() => compileTour(p, { viewport }), /points 1 to 4/);
});

test("E058: leads_m and drops_m are read per path point; a lead shrinking faster than the path runs is refused", () => {
  const shot = { type: "track", path: [[10, 50], [10, 50 + 1000 / M_PER_DEG]], offset_m: 0, alt_m: 100, duration_s: 1, easing: "linear", leads_m: [100, 300], drops_m: [100, 100] };
  const s = parseShotScript({ shots: [shot] }).shots[0] as { lead_m: number; lead_end_m?: number };
  assert.equal(s.lead_m, 100);
  // The base at b looks 100 + 0.2 b ahead; its gaze reaches the end where b + that = 1000: b = 750, the lead there 250.
  assert.ok(Math.abs(s.lead_end_m! - 250) < 1, `${s.lead_end_m}`);
  assert.throws(() => parseShotScript({ shots: [{ ...shot, leads_m: [1500, 100] }] }), /gaze would go back/);
  assert.throws(() => parseShotScript({ shots: [{ ...shot, drops_m: [100] }] }), /each path point/);
});

test("a follow looks sideways at a landmark it passes, and goes back to the line", () => {
  const p = plan();
  p.subjects = { tower: { name: "tower", footprint: [[10.0009, 50.0357], [10.0011, 50.0357], [10.0011, 50.0359], [10.0009, 50.0359]], structure: { radius_m: 30, top_m: 80 } } };
  (p.beats[0]!.motion as { speed_mps?: number }).speed_mps = 12; // the gaze swings at a pace the eye can follow
  (p.beats[0]!.motion as { landmarks?: unknown }).landmarks = [{ subject: "tower", near_m: 150, far_m: 400 }];
  const tour = compileTour(p, { viewport, world: { ground: () => 0 } });
  const shot = tour.script.shots[0] as unknown as { pois?: Array<{ alt?: number; near_m?: number; far_m?: number }>; pois_near_m?: number; pois_far_m?: number };
  assert.equal(shot.pois!.length, 1);
  assert.deepEqual([shot.pois_near_m, shot.pois_far_m], [150, 400], "shared by the landmarks, so each is held while it goes by");
  assert.ok(Math.abs(shot.pois![0]!.alt! - 40) < 0.5, "half of the tower's 80 m");
  // Along the road (due north) the bearing is 0; passing the tower, which stands to the east, it turns toward it, and back.
  const bearings = Array.from({ length: 800 }, (_, i) => tour.sample((tour.duration * i) / 799).camera.bearing);
  const turn = (b: number): number => Math.abs((((b + 540) % 360)) - 180);
  const far = Math.max(...bearings.map((b) => Math.min(turn(b), 360 - turn(b))));
  assert.ok(bearings.some((b) => b > 25 && b < 180), `it looks toward the tower (east): ${Math.max(...bearings)}`);
  assert.ok(Math.abs(bearings[0]!) < 3 || Math.abs(bearings[0]! - 360) < 3, `it starts along the line: ${bearings[0]}`);
  assert.ok(far >= 0);
  assert.throws(() => compileTour({ ...p, beats: [{ ...p.beats[0]!, motion: { type: "follow", line: "road", landmarks: [{ subject: "nowhere" }] } }] }, { viewport }), TourError);
});

/** A line with one hard corner: 1 km due north, then 1 km due east. */
const corner = (smooth_m?: number): DirectorPlan => ({
  title: "t", subjects: {},
  lines: { road: { name: "road", path: [[10, 50], [10, 50 + 1000 / M_PER_DEG], [10 + 1000 / (M_PER_DEG * Math.cos(50 * DEG)), 50 + 1000 / M_PER_DEG]] } },
  beats: [{ purpose: "round the corner", subject: "road", framing: { height_m: 100, pitch_deg: 70 }, motion: { type: "follow", line: "road", ...(smooth_m !== undefined ? { smooth_m } : {}) } }],
});
/** The compiled path in local metres, and how hard its heading steps, measured over 50 m chords. */
const pathOf = (p: DirectorPlan): Array<[number, number]> => {
  const shot = compileTour(p, { viewport, world: { ground: () => 0 } }).script.shots[0] as unknown as { path: Array<[number, number, number]> };
  const [lng0, lat0] = shot.path[0]!;
  return shot.path.map(([lng, lat]): [number, number] => [(lng - lng0) * M_PER_DEG * Math.cos(lat0 * DEG), (lat - lat0) * M_PER_DEG]);
};
const headingStep = (xy: Array<[number, number]>): number => {
  const bearings: number[] = [];
  for (let i = 0; i + 10 < xy.length; i++) {
    const [ax, ay] = xy[i]!, [bx, by] = xy[i + 10]!;
    bearings.push(Math.atan2(bx - ax, by - ay) / DEG);
  }
  let worst = 0;
  for (let i = 1; i < bearings.length; i++) worst = Math.max(worst, Math.abs(((bearings[i]! - bearings[i - 1]! + 540) % 360) - 180));
  return worst;
};

test("a follow's smooth_m widens the smoothing of its line: the corner's heading steps shrink and the corner is cut further", () => {
  const plain = pathOf(corner()), wide = pathOf(corner(800));
  assert.ok(headingStep(wide) < headingStep(plain), `heading steps: ${headingStep(plain)} plain, ${headingStep(wide)} at smooth_m 800`);
  const cornerAt: [number, number] = [0, 1000];
  const cut = (xy: Array<[number, number]>): number => Math.min(...xy.map(([x, y]) => Math.hypot(x - cornerAt[0], y - cornerAt[1])));
  assert.ok(cut(wide) > cut(plain), `the corner is cut further: ${cut(plain)} plain, ${cut(wide)} at smooth_m 800`);
});

test("a follow without smooth_m compiles as it always has (smooth_m at its default, 200, is the same plan)", () => {
  const a = compileTour(corner(), { viewport, world: { ground: () => 0 } });
  const b = compileTour(corner(200), { viewport, world: { ground: () => 0 } });
  assert.deepEqual(JSON.stringify(b.script.shots), JSON.stringify(a.script.shots));
  assert.throws(() => compileTour(corner(0), { viewport }), (e) => e instanceof TourError && /smooth_m/.test(e.message));
});

test("E067: an eye after a follow flies from where the follow comes to rest", () => {
  const p = plan();
  p.beats.push({ purpose: "pull up", subject: "road", framing: { pitch_deg: 55, height_m: 400 }, motion: { type: "eye", at: [10.001, 50.07], bearing_deg: 0 }, timing: { join_s: 3 } });
  const tour = compileTour(p, { viewport, world: { ground: () => 0 } });
  const rest = tour.reports[0]!.camera_at, eye = tour.script.shots[1] as unknown as { from: { lng: number; lat: number; alt: number; pitch: number }; join_s?: number };
  assert.ok(Math.abs(eye.from.lng - rest[0]) < 2e-5 && Math.abs(eye.from.lat - rest[1]) < 2e-5, "it starts at the follow's rest place");
  assert.ok(Math.abs(eye.from.alt - 200) < 1 && Math.abs(eye.from.pitch - 60) < 0.1, "at its height and pitch");
  assert.equal(eye.join_s, 3);
  assert.ok(tour.duration > tour.reports[0]!.duration_s! + 1, "and it is a flight, not a cut");
});

test("a line that carries its heights: the follow runs on the line's own surface, and the ground is not asked", () => {
  // A steady climb, 100 to 180 m over 8 km; the ground model claims 900 m everywhere.
  const p: DirectorPlan = {
    title: "t", subjects: {},
    lines: { deck: { name: "deck", path: [[10, 50, 100], [10, 50 + 8000 / M_PER_DEG, 180]] } },
    beats: [{ purpose: "along the deck", subject: "deck", framing: { height_m: 30, pitch_deg: 60 }, motion: { type: "follow", line: "deck" } }],
  };
  let asked = 0;
  const tour = compileTour(p, { viewport, world: { ground: () => { asked++; return 900; } } });
  for (let t = tour.duration * 0.2; t <= tour.duration * 0.8; t += tour.duration / 12) {
    const e = eye(tour.sample(t).camera);
    const onLine = 100 + 80 * (e.n / 8000);
    assert.ok(Math.abs(e.up - (onLine + 30)) < 3, `at ${e.n.toFixed(0)} m along, the camera is ${e.up.toFixed(1)} m up; the line's surface + 30 is ${(onLine + 30).toFixed(1)}`);
  }
  assert.equal(asked, 0, "the ground model was never asked");
});

test("a line that carries its heights: on a steady grade the camera is not lifted toward the highest surface in the window", () => {
  // 200 down to 20 m over 3 km (a 6% grade). Read from the ground model, the envelope lifts the camera toward the
  // ground 200 m behind it (12 m higher); on the line's own heights it holds its framing height over the deck.
  const ground = (_: number, lat: number): number => 200 - 180 * Math.min(1, Math.max(0, north(lat) / 3000));
  const withHeights: DirectorPlan = {
    title: "t", subjects: {},
    lines: { deck: { name: "deck", path: [[10, 50, 200], [10, 50 + 3000 / M_PER_DEG, 20]] } },
    beats: [{ purpose: "down the deck", subject: "deck", framing: { height_m: 10, pitch_deg: 60 }, motion: { type: "follow", line: "deck" } }],
  };
  const over = (tour: ReturnType<typeof compileTour>): number => {
    let worst = 0;
    for (let t = tour.duration * 0.25; t <= tour.duration * 0.75; t += tour.duration / 24) {
      const e = eye(tour.sample(t).camera);
      worst = Math.max(worst, Math.abs(e.up - (ground(10, 50 + e.n / M_PER_DEG) + 10)));
    }
    return worst;
  };
  assert.ok(over(compileTour(withHeights, { viewport, world: { ground } })) < 2, "the camera holds its height over the deck");
  const without: DirectorPlan = { ...withHeights, lines: { deck: { name: "deck", path: [[10, 50], [10, 50 + 3000 / M_PER_DEG]] } } };
  const lifted = over(compileTour(without, { viewport, world: { ground } }));
  assert.ok(lifted > 5, `from the ground model the same ride is lifted ${lifted.toFixed(1)} m by the envelope`);
});

test("a follow over a whole flight's line compiles: no spread of its samples into one call, and it plans its speed", () => {
  // 850 km due north, as the New Chitose to Haneda plan now writes it: one line, one follow. A follow samples its
  // line every 5 m, so this is about 170,000 samples; taking their largest by spreading them into Math.max threw
  // "Maximum call stack size exceeded", which is why the flight used to be nine segments (documents/continuous-joins.md).
  const p: DirectorPlan = {
    title: "t", subjects: {},
    lines: { route: { name: "route", path: [[10, 50], [10, 50 + 850000 / M_PER_DEG]] } },
    beats: [{ purpose: "the whole way", subject: "route", framing: { height_m: 10000, pitch_deg: 75 }, motion: { type: "follow", line: "route", smooth_m: 3000 }, timing: { pace: 4 } }],
  };
  const tour = compileTour(p, { viewport, world: { ground: () => 0 } });
  assert.equal(tour.script.shots.length, 1);
  const shot = tour.script.shots[0]!;
  assert.equal(shot.type, "track");
  if (shot.type !== "track") return;
  assert.ok(shot.path.length > 150000, `${shot.path.length} path points`);
  assert.ok((shot.motion?.cruise ?? 0) > 0, "the shot's cruise was found over all its samples");
  const timing = shot.timing!;
  assert.ok(timing.t.length > 300000, `${timing.t.length} timing samples, planned without walking the path for each`);
  for (let i = 1; i < timing.t.length; i += 997) assert.ok(timing.t[i]! > timing.t[i - 1]!, "the planned times increase");
  assert.ok(Number.isFinite(tour.duration) && tour.duration > 60, `one planned flight of ${tour.duration.toFixed(0)} s`);
});

test("heights on some of a line's points only are refused", () => {
  const p: DirectorPlan = {
    title: "t", subjects: {},
    lines: { deck: { name: "deck", path: [[10, 50, 100], [10, 50 + 1000 / M_PER_DEG]] } },
    beats: [{ purpose: "along", subject: "deck", framing: { height_m: 30, pitch_deg: 60 }, motion: { type: "follow", line: "deck" } }],
  };
  assert.throws(() => compileTour(p, { viewport }), (e) => e instanceof TourError && /some of its points only/.test(e.message));
});

test("a follow's framing keys sit at their geodesic arc length over a long line", () => {
  // About 870 km spanning 7.4 degrees of latitude, as the New Chitose to Haneda line does. Keys were once placed by
  // summing each leg in its own local frame while the line was sampled in its first point's frame; the two measures
  // disagree by kilometres at the far end, which put that tour's landing key past the runway. Keys and sampling now
  // share geodesic arc length: a key 20 km from the end, easing the height from 10,000 m to 15 m at the end, crosses
  // its midpoint 10 km from the end (the old compiler crossed it kilometres late, and ended still high).
  const R = 6378137;
  const geodesic = (a: [number, number], b: [number, number]): number => {
    const lat1 = a[1] * DEG, lat2 = b[1] * DEG, dLat = lat2 - lat1, dLng = (b[0] - a[0]) * DEG;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  };
  const along = (a: [number, number], b: [number, number], f: number): [number, number] => {
    const lat1 = a[1] * DEG, lat2 = b[1] * DEG, dLng = (b[0] - a[0]) * DEG, d = geodesic(a, b) / R;
    const wa = Math.sin((1 - f) * d) / Math.sin(d), wb = Math.sin(f * d) / Math.sin(d);
    const x = wa * Math.cos(lat1) + wb * Math.cos(lat2) * Math.cos(dLng);
    const y = wb * Math.cos(lat2) * Math.sin(dLng);
    const z = wa * Math.sin(lat1) + wb * Math.sin(lat2);
    return [a[0] + Math.atan2(y, x) / DEG, Math.atan2(z, Math.hypot(x, y)) / DEG];
  };
  const start: [number, number] = [143, 43], end: [number, number] = [139.8, 35.6];
  const length = geodesic(start, end);
  assert.ok(length > 800000 && length < 950000, `${length} m of line`);
  const near = along(start, end, (length - 20000) / length);
  // Densified as a real plan's line is (the flight plan's points are about 8 km apart): with only the two long legs
  // the old leg-sum measure happens to agree with the first point's frame, and the disagreement does not show.
  const path: Array<[number, number]> = [];
  for (let d = 0; d < length - 20000; d += 8000) path.push(along(start, end, d / length));
  path.push(near, end);
  const nearPoint = path.length - 1, endPoint = path.length;
  const p: DirectorPlan = {
    title: "t", subjects: {},
    lines: { route: { name: "route", path } },
    beats: [{
      purpose: "the whole way, down at the far end", subject: "route",
      framing: { height_m: 10000, pitch_deg: 1 },
      motion: { type: "follow", line: "route", smooth_m: 10, framing_at: [{ point: nearPoint, height_m: 10000, pitch_deg: 1 }, { point: endPoint, height_m: 15, pitch_deg: 1 }] },
      timing: { pace: 4 },
    }],
  };
  const tour = compileTour(p, { viewport, world: { ground: () => 0 } });
  const shot = tour.script.shots[0]!;
  assert.equal(shot.type, "track");
  if (shot.type !== "track") return;
  const drops = shot.drops_m!;
  const mid = (10000 + 15) / 2;
  const i = drops.findIndex((h) => h < mid);
  assert.ok(i > 0, "the height eases down before the end");
  // The camera sample whose framing crosses the midpoint stands a lead (height x tan(1 degree), about 90 m here)
  // before the gaze point the key names; smoothing and the 5 m sampling widen that to the tolerance below.
  const crossed = geodesic(start, [shot.path[i]![0], shot.path[i]![1]]);
  assert.ok(Math.abs(crossed - (length - 10000)) < 250, `midpoint at ${Math.round(crossed)} m, key midpoint at ${Math.round(length - 10000)} m`);
  assert.ok(drops[drops.length - 1]! < 20, `ends at the key's height, ${drops[drops.length - 1]}`);
});
