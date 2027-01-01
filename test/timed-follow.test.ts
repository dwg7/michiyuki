import assert from "node:assert/strict";
import { test } from "node:test";

import { cameraModel, compileTour, eyeOf, mapViewOf, mercator, type DirectorPlan, type EyePose, type Tour, type World } from "../src/index.js";

// A coast made up for this test, in metres east and north of (143, 43.5): the coast runs east with a bay and a headland's kink, then up
// one side of a peninsula 70 km long and 18 km wide at its root, round its tip and down the other side, then on east. Sea to the north.
const DEG = Math.PI / 180, M = 40075016.68557849 / 360, KX = M * Math.cos(43.5 * DEG);
const geo = ([x, y]: readonly [number, number]): [number, number] => [143 + x / KX, 43.5 + y / M];
const plane = (lng: number, lat: number): [number, number] => [(lng - 143) * KX, (lat - 43.5) * M];
const km = (list: Array<[number, number]>): Array<[number, number]> => list.map(([x, y]) => [x * 1000, y * 1000]);
const COAST = km([[0, 0], [30, 3], [60, -4], [90, 5], [120, 2], [150, 8], [180, 0], [190, 18], [199, 45], [205, 68], [208, 70], [211, 67], [212, 45], [213, 20], [220, -5], [260, 4], [300, -3], [330, 6], [362, 0]]);
const TIP = COAST[10]!, TOWN: [number, number] = [90_000, 3_000];
const LAND = [...COAST, [362_000, -300_000], [0, -300_000]] as Array<[number, number]>;
const onLand = (x: number, y: number): boolean => {
  let inside = false;
  for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
    const [ax, ay] = LAND[i]!, [bx, by] = LAND[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
};
const fromCoast = (x: number, y: number): number => COAST.slice(1).reduce((m, b, i) => {
  const a = COAST[i]!, d = [b[0] - a[0], b[1] - a[1]] as const, f = Math.min(1, Math.max(0, ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)));
  return Math.min(m, Math.hypot(x - a[0] - f * d[0], y - a[1] - f * d[1]));
}, Infinity);
/** Mountains: 220 m up for every kilometre inland, to 1,600 m (the peninsula has a ridge along it). */
const height = (x: number, y: number): number => (onLand(x, y) ? Math.min(1600, 0.22 * fromCoast(x, y)) : 0);
const world: World = { ground: (lng, lat) => height(...plane(lng, lat)), isSea: (lng, lat) => !onLand(...plane(lng, lat)) };

const spot = (name: string, p: readonly [number, number]) => ({ name, footprint: ([[-200, -200], [200, -200], [200, 200], [-200, 200]] as const).map(([x, y]) => geo([p[0] + x, p[1] + y])), look_at: geo(p) });
const plan = (seconds = 40, more: object[] = []): DirectorPlan => ({
  title: "a coast", subjects: { cape: spot("Cape", TIP), town: spot("Town", TOWN), far: spot("Far", [300_000, -3_000]), farther: spot("Farther", [330_000, 6_000]) },
  lines: { coast: { name: "coast", path: COAST.map(geo) } },
  beats: [{
    purpose: "the coast", subject: "coast", framing: { height_m: 1800, pitch_deg: 72 }, timing: { duration_s: seconds },
    motion: { type: "follow", line: "coast", stops: [
      { subject: "town", hold_s: 4.8, height_m: 1300, pass: "land", priority: 1 }, { subject: "cape", hold_s: 5, height_m: 1700, pass: "sea", priority: 2 }, ...more,
    ] as never },
  }],
});

const SCREENS = [[1280, 720], [375, 812]] as const;
const eyesOf = (tour: Tour): EyePose[] => Array.from({ length: Math.round(tour.duration / 0.05) + 1 }, (_, k) => eyeOf(tour.sample(k * 0.05).camera));
/** Where a point is in the frame, -1 to 1, right and up. */
function inFrame(tour: Tour, t: number, p: readonly [number, number], width: number, h: number): { x: number; y: number } | null {
  const c = tour.sample(t).camera, v = mapViewOf(c, h);
  const m = cameraModel({ lng: c.lng, lat: c.lat, zoom: v.zoom, bearing: c.bearing, pitch: c.pitch, width, height: h, centreZ: c.elevation ?? 0 });
  const [X, Y] = mercator(...geo(p)), r = [(X - m.mx) * m.K - m.position[0], -(Y - m.my) * m.K - m.position[1], height(...p) - m.position[2]] as const;
  const on = (a: readonly number[]): number => r[0] * a[0]! + r[1] * a[1]! + r[2] * a[2]!, z = on(m.f);
  return z > 0 ? { x: ((on(m.right) / z) * m.pxPerUnit) / (width / 2), y: ((on(m.up) / z) * m.pxPerUnit) / (h / 2) } : null;
}
/** The longest run (first and last sample, 0.05 s apart) for which `ok` holds. */
function longest(n: number, ok: (k: number) => boolean): [number, number] {
  let best: [number, number] = [0, 0], from = -1;
  for (let k = 0; k <= n; k++) if (k < n && ok(k)) { if (from < 0) from = k; } else if (from >= 0) { if (k - 1 - from > best[1] - best[0]) best = [from, k - 1]; from = -1; }
  return best;
}
const turned = (a: number, b: number): number => Math.abs(((b - a + 540) % 360) - 180);

test("a follow with stops takes the seconds asked for, 0.05 s at most off", () => {
  for (const s of [25, 40, 61.37]) assert.ok(Math.abs(compileTour(plan(s), { viewport: { width: 1280, height: 720 }, world }).duration - s) <= 0.05);
});

test("the cape and the town are held: 4 s on end within 9 km, in the middle of the frame, on a wide and a tall screen", (t) => {
  for (const [w, h] of SCREENS) {
    const tour = compileTour(plan(), { viewport: { width: w, height: h }, world }), eyes = eyesOf(tour);
    assert.deepEqual(tour.diagnostics, []);
    for (const [name, p] of [["cape", TIP], ["town", TOWN]] as const) {
      const run = longest(eyes.length, (k) => {
        const f = inFrame(tour, k * 0.05, p, w, h), e = plane(eyes[k]!.lng, eyes[k]!.lat);
        return !!f && Math.abs(f.x) <= 0.75 && f.y <= 0.6 && f.y >= -0.76 && Math.hypot(e[0] - p[0], e[1] - p[1]) < 9000;
      });
      const seconds = (run[1] - run[0]) * 0.05;
      t.diagnostic(`${w}x${h} ${name}: ${seconds.toFixed(2)} s`);
      assert.ok(seconds >= 4, `${w}x${h}: ${name} held ${seconds} s`);
      if (name === "cape") for (let k = run[0]; k <= run[1]; k++) {
        const e = eyes[k]!, [x, y] = plane(e.lng, e.lat);
        assert.ok(!onLand(x, y), `the camera is over land at ${k * 0.05} s`);
        for (let j = 1; j < 40; j++) { const f = j / 40; assert.ok(height(x + (p[0] - x) * f, y + (p[1] - y) * f) <= e.alt + (height(...p) - e.alt) * f + 1, `the tip is hidden at ${k * 0.05} s`); }
      }
    }
  }
});

test("it turns 50 degrees at most in any second, keeps 300 m over the ground, and goes by at an even rate between the stops", (t) => {
  const tour = compileTour(plan(), { viewport: { width: 1280, height: 720 }, world }), eyes = eyesOf(tour);
  let most = 0, low = Infinity;
  eyes.forEach((e, k) => { if (k >= 20) most = Math.max(most, turned(eyes[k - 20]!.bearing, e.bearing)); low = Math.min(low, e.alt - height(...plane(e.lng, e.lat))); });
  const held = tour.reports[0]!.stops!, flow: number[] = [];
  for (let k = 1; k < eyes.length; k++) {
    const s = k * 0.05, a = plane(eyes[k - 1]!.lng, eyes[k - 1]!.lat), b = plane(eyes[k]!.lng, eyes[k]!.lat);
    // Between the stops: the setting off, the coming to rest and the second and a half round a hold are the ramps.
    if (s < 1.5 || s > tour.duration - 1.5 || held.some((q) => s > q.from_s - 1.5 && s < q.to_s + 1.5)) continue;
    flow.push(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05 / (eyes[k]!.alt - height(...b)));
  }
  const mean = flow.reduce((x, v) => x + v, 0) / flow.length, spread = Math.sqrt(flow.reduce((x, v) => x + (v - mean) ** 2, 0) / flow.length) / mean;
  t.diagnostic(`most turn in 1 s ${most.toFixed(1)} degrees, lowest ${low.toFixed(0)} m, flow ${mean.toFixed(2)} heights/s, spread ${spread.toFixed(3)} over ${flow.length} samples, length ${tour.reports[0]!.length_m} m, top ${tour.reports[0]!.top_m} m, holds ${JSON.stringify(held)}`);
  assert.ok(most <= 50, `${most} degrees in a second`);
  assert.ok(low >= 300, `${low} m over the ground`);
  assert.ok(flow.length > 200 && spread <= 0.25, `spread ${spread}`);
});

test("too little time: the least important stops are dropped and named", () => {
  const tour = compileTour(plan(25, [{ subject: "far", hold_s: 5, height_m: 1300 }, { subject: "farther", hold_s: 5, height_m: 1300 }]), { viewport: { width: 1280, height: 720 }, world });
  const said = tour.diagnostics.find((d) => /dropped/.test(d.message));
  assert.ok(said && /dropped farther, far/.test(said.message), JSON.stringify(tour.diagnostics));
  assert.ok(tour.reports[0]!.stops!.some((s) => s.name === "cape"));
  assert.ok(Math.abs(tour.duration - 25) <= 0.05);
});

test("a follow with stops says what it needs, and one without keeps the seconds of its speed", () => {
  const p = plan();
  delete p.beats[0]!.timing;
  assert.throws(() => compileTour(p, { viewport: { width: 1280, height: 720 }, world }), /duration_s/);
  const plain = plan(), { stops: _stops, ...motion } = plain.beats[0]!.motion as { stops: unknown; type: "follow"; line: string };
  plain.beats[0]!.motion = motion;
  const tour = compileTour(plain, { viewport: { width: 1280, height: 720 }, world });
  assert.equal(tour.script.shots[0]!.type, "track");
  assert.ok(tour.diagnostics.some((d) => /duration_s is not used/.test(d.message)));
});

// Issue #73: the turn of the bearing in each second, over flat ground.
const flat: World = { ground: () => 0, isSea: () => false };
type Stop73 = { at: readonly [number, number]; hold_s: number; height_m: number; pass?: string; gaze?: string };
function flown(path: Array<[number, number]>, seconds: number, stops: Stop73[], view = [1280, 720]) {
  const tour = compileTour({
    title: "t", subjects: Object.fromEntries(stops.map((s, i) => [`s${i}`, spot(`s${i}`, s.at)])), lines: { l: { name: "l", path: path.map(geo) } },
    beats: [{ purpose: "p", subject: "s0", framing: { height_m: 1300, pitch_deg: 75 }, timing: { duration_s: seconds }, motion: { type: "follow", line: "l", stops: stops.map(({ at: _at, ...s }, i) => ({ subject: `s${i}`, ...s })) as never } }],
  }, { viewport: { width: view[0]!, height: view[1]! }, world: flat });
  const eyes = eyesOf(tour), b = [0];
  for (let k = 1; k < eyes.length; k++) b.push(b[k - 1]! + ((eyes[k]!.bearing - eyes[k - 1]!.bearing + 540) % 360) - 180);
  const inOne = b.slice(20).map((v, k) => Math.abs(v - b[k]!));
  return { tour, eyes, most: Math.max(...inOne), over45: inOne.filter((v) => v > 45).length * 0.05 };
}
const EAST: Array<[number, number]> = Array.from({ length: 41 }, (_, k) => [k * 2050, 0]);
const RAIL: Array<[number, number]> = Array.from({ length: 121 }, (_, k) => [(k * 82_000) / 120, 6000 * Math.sin((k / 60) * Math.PI)]);

test("stops passed with the gaze ahead: no turn on a straight line, and the camera still comes down for the hold", (t) => {
  for (const off of [0, 200]) for (const at of [0, 41_000]) {
    const { tour, eyes, most } = flown(EAST, 30, [{ at: [at, off], hold_s: 3, height_m: 700, gaze: "ahead" }]);
    assert.ok(most <= 5, `${most} degrees in a second`);
    const held = tour.reports[0]!.stops![0]!;
    // Slowing down and speeding up again take about a quarter of a second off each end of the hold.
    assert.ok(held.to_s - held.from_s >= 2.4, JSON.stringify(held));
    for (let k = Math.ceil(held.from_s * 20); k <= held.to_s * 20; k++) assert.ok(Math.abs(eyes[k]!.alt - 700) <= 70, `${eyes[k]!.alt} m at ${k * 0.05} s`);
    assert.ok(Math.abs(tour.duration - 30) <= 0.05);
  }
  const rail = flown(RAIL, 30, [30, 60, 90].map((k) => ({ at: [RAIL[k]![0], RAIL[k]![1] + 150] as const, hold_s: 3, height_m: 1300, gaze: "ahead" })));
  t.diagnostic(`railway: ${rail.most.toFixed(1)} degrees in a second`);
  assert.ok(rail.most <= 35 && rail.over45 === 0);
});

test("a stop looked at close beside the line is held on the way to it, and not followed out behind", (t) => {
  let worst = 0;
  for (const line of [EAST, RAIL]) for (const height of [700, 1300, 2600]) for (const share of [0, 0.3, 0.6, 1]) for (const k of [0, 0.25, 0.5, 1]) {
    const on = line[Math.round(k * (line.length - 1))]!;
    const { most, tour } = flown(line, 30, [{ at: [on[0], on[1] + share * height], hold_s: 3, height_m: height }]);
    worst = Math.max(worst, most);
    assert.ok(most <= 45, `${most} degrees in a second: ${height} m, ${share} heights aside, at ${k}`);
    assert.ok(Math.abs(tour.duration - 30) <= 0.05);
  }
  t.diagnostic(`most turn in 1 s ${worst.toFixed(1)} degrees`);
  for (const [w, h] of SCREENS) {
    const p = [41_000, 200] as const, { tour, eyes } = flown(EAST, 30, [{ at: p, hold_s: 3, height_m: 1300 }], [w, h]);
    const run = longest(eyes.length, (k) => { const s = tour.sample(k * 0.05).camera, v = mapViewOf(s, h), m = cameraModel({ lng: s.lng, lat: s.lat, zoom: v.zoom, bearing: s.bearing, pitch: s.pitch, width: w, height: h, centreZ: s.elevation ?? 0 });
      const [X, Y] = mercator(...geo(p)), r = [(X - m.mx) * m.K - m.position[0], -(Y - m.my) * m.K - m.position[1], -m.position[2]] as const, on = (a: readonly number[]): number => r[0] * a[0]! + r[1] * a[1]! + r[2] * a[2]!, z = on(m.f);
      return z > 0 && Math.abs(((on(m.right) / z) * m.pxPerUnit) / (w / 2)) <= 0.75 && Math.abs(((on(m.up) / z) * m.pxPerUnit) / (h / 2)) <= 0.76; });
    assert.ok((run[1] - run[0]) * 0.05 >= 3, `${w}x${h}: in the frame ${(run[1] - run[0]) * 0.05} s`);
  }
});

test("going round the cape and the town turns 50 degrees at most in a second, and hardly ever over 45", (t) => {
  for (const [w, h] of SCREENS) {
    const r = flown(COAST, 40, [{ at: COAST[3]!, hold_s: 4.8, height_m: 1300, pass: "left" }, { at: TIP, hold_s: 5, height_m: 1700, pass: "left" }], [w, h]);
    t.diagnostic(`${w}x${h}: ${r.most.toFixed(1)} degrees, ${r.over45.toFixed(2)} s over 45`);
    assert.ok(r.most <= 50 && r.over45 <= 1);
  }
});

// Issue #90: a big turn just after a stop must not turn the gaze away before the hold ends. North 60 km, then 150 degrees right
// for 60 km; a stop passed on the right 10 km before the corner, held 6 s. The gaze used to be 21 degrees off it half a second
// before the hold ended, with no warning.
test("a stop gone round is held to the end of its hold, however big the turn after it", (t) => {
  const dir = [Math.sin(150 * DEG), Math.cos(150 * DEG)] as const;
  const path: Array<[number, number]> = [[0, -60_000], [0, 0], [dir[0] * 60_000, dir[1] * 60_000]];
  const at = [0, -10_000] as const;
  const { tour, eyes, most } = flown(path, 60, [{ at, hold_s: 6, height_m: 1300, pass: "right" }], [375, 812]);
  const held = tour.reports[0]!.stops![0]!;
  let off = 0;
  for (let k = Math.ceil((held.from_s + 0.5) * 20); k <= Math.floor((held.to_s - 0.5) * 20); k++) {
    const e = eyes[k]!, [x, y] = plane(e.lng, e.lat);
    off = Math.max(off, turned(e.bearing, Math.atan2(at[0] - x, at[1] - y) / DEG));
  }
  t.diagnostic(`held ${held.from_s} to ${held.to_s} s, ${off.toFixed(2)} degrees off at most, ${most.toFixed(1)} degrees in a second`);
  assert.ok(held.to_s - held.from_s >= 5.5, JSON.stringify(held));
  assert.ok(off <= 5.1, `${off} degrees off during the hold`);
  assert.ok(most <= 50, `${most} degrees in a second`);
  assert.deepEqual(tour.diagnostics, []);
});

// Issue #73, tobe's case: the camera goes by the goal while still high, then turns north and ends beside it.
test("an arrival ends on its goal, also when the line went by it on the way down", (t) => {
  const kx = 111320 * Math.cos(35.7 * DEG), at = ([x, y]: readonly [number, number]): [number, number] => [140.8 + x / kx, 35.7 + y / 111130], goal = at([0, 0]);
  const line = km([[-200, -45], [-9, -4.3], [-2.6, -3.5], [1.5, -4.4], [3.2, -4.4], [3.3, -4], [1.84, 0.47]]).map(at);
  const width = 375, height = 812;
  const tour = compileTour({
    title: "x", subjects: { g: { name: "goal", footprint: ([[-100, -100], [100, -100], [0, 100]] as const).map(at), look_at: goal } }, lines: { l: { name: "l", path: line } },
    beats: [{ purpose: "x", subject: "g", framing: { height_m: 1300, pitch_deg: 68 }, timing: { duration_s: 30 }, motion: { type: "follow", line: "l", stops: [{ subject: "g", hold_s: 5, height_m: 720 }] } }],
  }, { viewport: { width, height, fov_deg: 45 }, world: flat });
  const n = Math.round(tour.duration / 0.05), first = n - 97; // the last 4.9 s
  const seen = Array.from({ length: n - first + 1 }, (_, i) => {
    const s = tour.sample((first + i) * 0.05).camera, v = mapViewOf(s, height), m = cameraModel({ lng: s.lng, lat: s.lat, zoom: v.zoom, bearing: s.bearing, pitch: s.pitch, width, height, centreZ: s.elevation ?? 0 });
    const [X, Y] = mercator(...goal), r = [(X - m.mx) * m.K - m.position[0], -(Y - m.my) * m.K - m.position[1], -m.position[2]] as const;
    const on = (a: readonly number[]): number => r[0] * a[0]! + r[1] * a[1]! + r[2] * a[2]!, z = on(m.f), e = eyeOf(s);
    assert.ok(z > 0, "the goal is behind the camera");
    return { x: ((on(m.right) / z) * m.pxPerUnit) / (width / 2), y: ((on(m.up) / z) * m.pxPerUnit) / (height / 2), far: Math.hypot((e.lng - goal[0]) * kx, (e.lat - goal[1]) * 111130, e.alt), bearing: e.bearing };
  });
  const end = seen.at(-1)!, wide = Math.max(...seen.map((s) => Math.abs(s.x)));
  const closes = 1 - end.far / seen.at(-21)!.far, turn = Math.max(...seen.slice(20).map((s, k) => turned(seen[k]!.bearing, s.bearing)));
  t.diagnostic(`${(wide * 100).toFixed(0)}% across at most, ends ${end.x.toFixed(2)} ${end.y.toFixed(2)}, closes ${(closes * 100).toFixed(1)}%, turns ${turn.toFixed(1)} degrees a second`);
  assert.ok(wide <= 0.4, `${wide} across`);
  assert.ok(Math.abs(end.x) <= 0.1 && Math.abs(end.y) <= 0.2, `ends at ${end.x} ${end.y}`);
  assert.ok(closes < 0.12 && turn <= 36);
});

// Issue #73: tobe's flight from Nemuro to Wakkanai in 40 s, coarsened to a few points (coastline: Global Map Japan, GSI).
function nemuro(width: number, height: number) {
  const line: [number, number][] = [[145.66, 43.36], [145.43, 43.29], [145.27, 43.42], [145.35, 43.57], [145.14, 43.66], [145.09, 43.83], [145.18, 43.99], [145.29, 44.15], [145.36, 44.31], [145.22, 44.24], [145.04, 44.12], [144.87, 43.99], [144.65, 43.92], [144.4, 43.95], [144.26, 44.09], [144.04, 44.13], [143.8, 44.18], [143.56, 44.25], [143.36, 44.36], [143.17, 44.47], [142.97, 44.58], [142.81, 44.72], [142.66, 44.86], [142.54, 45.02], [142.38, 45.15], [142.22, 45.29], [142.05, 45.42], [141.89, 45.51], [141.7, 45.43]];
  const stops = [{ at: [145.335, 44.342], hold_s: 4.08, height_m: 1700, pass: "right", radius_m: 4760 }, { at: [144.265, 44.02], hold_s: 4.93, height_m: 1300, pass: "left", radius_m: 3640 }, { at: [141.9365, 45.5225], hold_s: 4.08, height_m: 1700, pass: "right", radius_m: 4760 }, { at: [141.678, 45.418], hold_s: 3.9, height_m: 720 }] as const;
  const names = ["shiretoko", "abashiri", "soya", "wakkanai"], fov_deg = 53.1215;
  const tour = compileTour({
    title: "x", lines: { l: { name: "l", path: line } },
    subjects: Object.fromEntries(stops.map((s, i) => [names[i]!, { name: names[i]!, footprint: [[s.at[0] - 0.001, s.at[1] - 0.001], [s.at[0] + 0.001, s.at[1] - 0.001], [s.at[0], s.at[1] + 0.001]] as [number, number][], look_at: [s.at[0], s.at[1]] as [number, number] }])),
    beats: [{ purpose: "x", subject: "shiretoko", framing: { height_m: 1300, pitch_deg: 75 }, timing: { duration_s: 40 }, motion: { type: "follow", line: "l", stops: stops.map(({ at: _, ...s }, i) => ({ ...s, subject: names[i]! })) } }],
  }, { viewport: { width, height, fov_deg }, world: { ground: () => 0, isSea: () => true } });
  const tanV = Math.tan((fov_deg * DEG) / 2);
  const longest = stops.map((s) => {
    let most = 0, run = 0;
    for (let k = 0; k <= 800; k++) {
      const e = eyeOf(tour.sample(k * 0.05).camera), dx = (s.at[0] - e.lng) * 111320 * Math.cos(e.lat * DEG), dy = (s.at[1] - e.lat) * 111320;
      const b = e.bearing * DEG, q = e.pitch * DEG, fw = dx * Math.sin(b) + dy * Math.cos(b), z = fw * Math.sin(q) + e.alt * Math.cos(q);
      const x = (dx * Math.cos(b) - dy * Math.sin(b)) / z / tanV / (width / height), y = (fw * Math.cos(q) - e.alt * Math.sin(q)) / z / tanV;
      run = z > 0 && Math.abs(x) <= 0.75 && y <= 0.6 && y >= -0.76 ? run + 1 : 0;
      most = Math.max(most, run);
    }
    return most * 0.05;
  });
  return { tour, names, stops, longest };
}

// Point 2 of the issue: the gaze has far to swing just before the second stop, and on a narrow frame it was late for most of its hold.
test("a stop gone round is turned to sooner when the gaze would be late for it", (t) => {
  const { longest } = nemuro(375, 812);
  t.diagnostic(`in frame ${longest.map((v) => v.toFixed(1)).join(" ")} s`);
  assert.ok(longest[0]! >= 3.9 && longest[1]! >= 5.5 && longest[2]! >= 3.9, longest.join(" "));
});

test("a looked-at stop that is not in the frame for long is named, with what it got", (t) => {
  let named = 0;
  for (const [width, height] of [[375, 812], [220, 812], [1280, 720]] as const) {
    const { tour, names, stops, longest } = nemuro(width, height);
    const short = names.flatMap((name, i) => (longest[i]! < Math.min(stops[i]!.hold_s, 4) - 1e-9 ? [`${name}: ${(Math.floor(longest[i]! * 10 + 1e-6) / 10).toFixed(1)}`] : []));
    const said = tour.diagnostics.flatMap((d) => { const m = /^(\w+): in the frame for ([\d.]+) s on end/.exec(d.message); return m ? [`${m[1]}: ${Number(m[2]).toFixed(1)}`] : []; });
    t.diagnostic(`${width}x${height}: ${said.join(", ") || "none"}`);
    assert.deepEqual(said.sort(), short.sort());
    named += said.length;
  }
  assert.ok(named > 0, "no case names a stop");
});

// Two stops at one subject have one name between them; what is said of a stop must be said of that stop.
function twice(second: string, stops: ReadonlyArray<{ subject: string; at: readonly [number, number] } & Record<string, unknown>>, seconds: number, width: number, sea: boolean): string[] {
  const line = Array.from({ length: 41 }, (_, k): [number, number] => [k * 4000, 0]);
  const named = stops.map((s, i) => (i ? s : { ...s, subject: second }));
  return compileTour({
    title: "t", subjects: Object.fromEntries(named.map((s) => [s.subject, spot(s.subject, s.at)])), lines: { l: { name: "l", path: line.map(geo) } },
    beats: [{ purpose: "p", subject: "goal", framing: { height_m: 1300, pitch_deg: 75 }, timing: { duration_s: seconds }, motion: { type: "follow", line: "l", stops: named.map(({ at: _at, ...s }) => ({ hold_s: 4, height_m: 1300, ...s })) as never } }],
  }, { viewport: { width, height: 812 }, world: { ground: () => 0, isSea: () => sea } }).diagnostics.map((d) => d.message);
}

test("a stop that is kept is checked for the frame also when another stop at its subject is dropped", () => {
  const stops = [{ subject: "x", at: [128_000, 2200], pass: "left", priority: 1 }, { subject: "town", at: [80_000, 0], pass: "left", priority: 3 }, { subject: "goal", at: [128_000, 2200], pass: "left", priority: 2 }] as const;
  const apart = twice("other", stops, 18, 220, false), same = twice("goal", stops, 18, 220, false);
  assert.ok(apart.some((m) => /dropped other$/.test(m)) && apart.some((m) => /^goal: in the frame for/.test(m)), `the case shows nothing: ${apart.join("; ")}`);
  assert.deepEqual(same, apart.map((m) => m.replace("dropped other", "dropped goal")));
});

test("a stop passed on the wrong side is named with its own side, not with that of another stop at its subject", () => {
  const at = [80_000, 0] as const;
  for (const [first, sea, side] of [["sea", true, "land"], ["left", false, "sea"]] as const) {
    const said = twice("goal", [{ subject: "x", at, pass: first }, { subject: "goal", at, pass: side }], 60, 1280, sea);
    assert.deepEqual(said, [`goal: the camera is not over the ${side} all the while it is held`]);
  }
});

// The plane a timed follow is laid out in has one scale to the east for the whole line; the gaze has to be true at every latitude of it.
test("on a long line the gaze is on each stop while it is held, however far north or south", (t) => {
  const from = [130.5, 31.5] as const, to = [141.7, 45.4] as const, along = (f: number): [number, number] => [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f];
  const even = Array.from({ length: 41 }, (_, k) => along(k / 40)), bunched = [...Array.from({ length: 61 }, (_, k) => along((k / 60) * 0.09)), along(0.4), along(0.7), along(1)];
  const at = { south: along(0.075), middle: along(0.5), north: along(0.925) };
  for (const [name, path] of [["even", even], ["bunched", bunched]] as const) for (const pass of ["left", "right"] as const) {
    const tour = compileTour({
      title: "t", lines: { l: { name: "l", path } },
      subjects: Object.fromEntries(Object.entries(at).map(([k, p]) => [k, { name: k, look_at: p, footprint: [[p[0] - 0.001, p[1] - 0.001], [p[0] + 0.001, p[1] - 0.001], [p[0], p[1] + 0.001]] as [number, number][] }])),
      beats: [{ purpose: "p", subject: "south", framing: { height_m: 1300, pitch_deg: 75 }, timing: { duration_s: 120 }, motion: { type: "follow", line: "l", stops: Object.keys(at).map((subject) => ({ subject, hold_s: 5, height_m: 1300, pass })) } }],
    }, { viewport: { width: 375, height: 812 }, world: flat });
    const eyes = eyesOf(tour), held = tour.reports[0]!.stops!;
    assert.deepEqual(held.map((q) => q.name), Object.keys(at));
    let bearing = 0, pitch = 0;
    for (const q of held) for (let k = Math.ceil((q.from_s + 0.5) * 20); k <= (q.to_s - 0.5) * 20; k++) {
      const e = eyes[k]!, p = at[q.name as keyof typeof at], east = (p[0] - e.lng) * M * Math.cos(e.lat * DEG), north = (p[1] - e.lat) * M;
      bearing = Math.max(bearing, turned(e.bearing, Math.atan2(east, north) / DEG));
      pitch = Math.max(pitch, Math.abs(e.pitch - Math.atan2(Math.hypot(east, north), e.alt) / DEG));
    }
    const b = [0];
    for (let k = 1; k < eyes.length; k++) b.push(b[k - 1]! + ((eyes[k]!.bearing - eyes[k - 1]!.bearing + 540) % 360) - 180);
    const most = Math.max(...b.slice(20).map((v, k) => Math.abs(v - b[k]!)));
    t.diagnostic(`${name}, ${pass}: bearing ${bearing.toFixed(2)}, pitch ${pitch.toFixed(2)} degrees off at most, ${most.toFixed(1)} degrees in a second`);
    assert.ok(bearing <= 1 && pitch <= 1, `${name}, ${pass}: ${bearing} and ${pitch} degrees off`);
    assert.ok(most <= 50, `${name}, ${pass}: ${most} degrees in a second`);
  }
});
