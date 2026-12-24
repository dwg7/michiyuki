import assert from "node:assert/strict";
import { test } from "node:test";

import {
  cameraModel, compileTour, distanceForZoom, eyeOf, fillOf, mapViewOf, parseShotScript, playShots, zoomForDistance,
  type CameraState, type DirectorPlan, type MapView, type PlayerMap,
} from "../src/index.js";

const H = 720, W = 1280, M = 40075016.68557849 / 360, DEFAULT_DEG = 36.86989764584402;
const FOVS = [20, 36.87, 55, 70];
const ring: Array<[number, number]> = [[129.72, 33.18], [129.724, 33.18], [129.724, 33.183], [129.72, 33.183]];

/** A map as MapLibre is: the zoom sets the scale at the centre, the field of view how far away the camera is for it. */
function fakeMap(fov = DEFAULT_DEG) {
  const view = { lng: 129.72, lat: 33.18, zoom: 14, pitch: 50, bearing: 10 };
  let pending: ((now: number) => void) | undefined, now = 0;
  const cameras: CameraState[] = [];
  const map: PlayerMap = {
    jumpTo: (o: MapView) => {
      Object.assign(view, { lng: o.center[0], lat: o.center[1], zoom: o.zoom, pitch: o.pitch, bearing: o.bearing });
      cameras.push({ lng: view.lng, lat: view.lat, distance: distanceForZoom(view.zoom, H, view.lat, fov), pitch: view.pitch, bearing: view.bearing, elevation: o.elevation ?? 0 });
    },
    getCenter: () => view, getZoom: () => view.zoom, getPitch: () => view.pitch, getBearing: () => view.bearing, getMaxPitch: () => 85,
    getVerticalFieldOfView: () => fov, setVerticalFieldOfView: (f) => { fov = f; },
    getCanvas: () => ({ clientHeight: H }), getContainer: () => ({ addEventListener: () => {}, removeEventListener: () => {} }),
  };
  const run = (): void => { while (pending) { const cb = pending; pending = undefined; cb(now); now += 200; } };
  return { map, cameras, run, fov: () => fov, frames: { request: (cb: (now: number) => void) => { pending = cb; return 1; }, cancel: () => { pending = undefined; } } };
}
const metres = (a: CameraState, b: CameraState): number => {
  const p = eyeOf(a), q = eyeOf(b);
  return Math.hypot((p.lng - q.lng) * M * Math.cos((p.lat * Math.PI) / 180), (p.lat - q.lat) * M, p.alt - q.alt);
};

test("fov_deg: the default stated is the default left out", () => {
  assert.ok(Math.abs(distanceForZoom(15, H, 33, DEFAULT_DEG) - distanceForZoom(15, H, 33)) < 1e-6);
  assert.ok(Math.abs(zoomForDistance(900, H, 33, DEFAULT_DEG) - zoomForDistance(900, H, 33)) < 1e-12);
  assert.throws(() => distanceForZoom(15, H, 33, 0), /fov_deg/);
  assert.throws(() => distanceForZoom(15, H, 33, NaN), /fov_deg/);
});

test("fov_deg: a script played with it has its camera where it is without it, within 0.1 m", () => {
  const script = parseShotScript({ shots: [
    { type: "crane", duration_s: 1, look_at: { lng: 129.72, lat: 33.18 }, to: { alt_m: 900 } }, // from the map's own view
    { type: "hold", duration_s: 1, look_at: { lng: 129.72, lat: 33.18 }, camera: { zoom: 15.5, pitch: 60, bearing: 30 } },
    { type: "orbit", duration_s: 2, look_at: { lng: 129.72, lat: 33.18 }, camera: { alt_m: 400, radius_m: 800 } },
    { type: "track", duration_s: 4, path: [[129.72, 33.18], [129.73, 33.18]], alt_m: 120, offset_m: 60, lead_m: 50, look_at: { lng: 129.76, lat: 33.2 } },
  ] });
  const play = (fov_deg?: number) => {
    const f = fakeMap();
    playShots(f.map, script, { frames: f.frames, ...(fov_deg === undefined ? {} : { fov_deg }) });
    assert.ok(Math.abs(f.fov() - DEFAULT_DEG) < 1e-9, "the map is not touched before the first frame");
    f.run();
    return f;
  };
  const plain = play();
  for (const fov of FOVS) {
    const wide = play(fov);
    assert.equal(wide.fov(), fov);
    assert.equal(wide.cameras.length, plain.cameras.length);
    wide.cameras.forEach((c, k) => assert.ok(metres(c, plain.cameras[k]!) <= 0.1, `${fov} degrees, frame ${k}: ${metres(c, plain.cameras[k]!)} m`));
  }
  // Played again on the map left at another field of view, the start is still where that map's camera stands.
  const again = fakeMap(60);
  const before = { lng: 129.72, lat: 33.18, distance: distanceForZoom(14, H, 33.18, 60), pitch: 50, bearing: 10, elevation: 0 };
  playShots(again.map, parseShotScript({ shots: [{ type: "crane", duration_s: 1, look_at: { lng: 129.72, lat: 33.18 }, to: { alt_m: 900 } }] }), { frames: again.frames, fov_deg: 60 });
  again.run();
  assert.ok(metres(again.cameras[0]!, before) <= 0.1);
});

test("fov_deg: a map that cannot set it, and an angle out of range, are refused", () => {
  const f = fakeMap(), script = parseShotScript({ shots: [{ type: "hold", duration_s: 1, look_at: { lng: 0, lat: 0 }, camera: {} }] });
  assert.throws(() => playShots(f.map, script, { frames: f.frames, fov_deg: 200 }), /between/);
  const { setVerticalFieldOfView: _set, ...bare } = f.map;
  assert.throws(() => playShots(bare, script, { frames: f.frames, fov_deg: 50 }), /setVerticalFieldOfView/);
});

test("fov_deg: a plan's fill of 0.6 is 0.6 of the frame at 20 to 70 degrees, on a wide and a tall screen", () => {
  const plan: DirectorPlan = { title: "t", subjects: { s: { name: "s", footprint: ring } }, beats: [
    { purpose: "p", subject: "s", framing: { fill: 0.6, pitch_deg: 50, from: { bearing_deg: 20 } }, motion: { type: "hold" }, timing: { duration_s: 4 } },
  ] };
  const ranges: number[] = [];
  for (const [width, height] of [[W, H], [375, 812]] as const) for (const fov_deg of FOVS) {
    const tour = compileTour(plan, { viewport: { width, height, fov_deg }, world: { ground: () => 0 } });
    const c = tour.sample(tour.duration).camera, v = mapViewOf(c, height, 85, fov_deg);
    const fill = fillOf({ lng: c.lng, lat: c.lat, zoom: v.zoom, bearing: c.bearing, pitch: c.pitch, width, height, centreZ: 0, fov_deg }, ring);
    assert.ok(Math.abs(fill - 0.6) <= 0.02, `${width}x${height} at ${fov_deg} degrees: ${fill}`);
    ranges.push(c.distance);
  }
  assert.ok(ranges[0]! > 2 * ranges[3]!, "a narrow view stands farther off");
});

test("fov_deg: the linter looks through the same frame", () => {
  // Data only within 1 km of the look-at point: the wider the frame, the more of it is without data.
  const hasData = (lng: number, lat: number): boolean => Math.hypot((lng - 129.72) * M * 0.837, (lat - 33.18) * M) < 1000;
  const script = { shots: [{ type: "hold", duration_s: 1, look_at: { lng: 129.72, lat: 33.18 }, camera: { range_m: 2000, pitch: 30, bearing: 0 } }] };
  const lint = (fov_deg?: number) => compileTour(script, { viewport: { width: W, height: H, ...(fov_deg ? { fov_deg } : {}) }, world: { ground: () => 0, hasData } }).check().lint!.frames[0]!;
  const [narrow, plain, wide] = [lint(20), lint(), lint(70)];
  assert.ok(narrow.dataShare > plain.dataShare && plain.dataShare > wide.dataShare, `${narrow.dataShare} ${plain.dataShare} ${wide.dataShare}`);
  assert.ok(Math.abs(narrow.altitude - plain.altitude) < 0.1 && Math.abs(wide.altitude - plain.altitude) < 0.1);
  assert.ok(cameraModel({ lng: 0, lat: 0, zoom: 10, bearing: 0, pitch: 0, width: W, height: H, centreZ: 0, fov_deg: 70 }).pxPerUnit < cameraModel({ lng: 0, lat: 0, zoom: 10, bearing: 0, pitch: 0, width: W, height: H, centreZ: 0 }).pxPerUnit);
});
