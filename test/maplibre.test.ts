import assert from "node:assert/strict";
import { test } from "node:test";

import { attachTour } from "../src/maplibre.js";

/** As much of a MapLibre map as the adapter and the player touch without a control (the control needs a DOM). */
const fakeMap = (o: { terrain?: (lng: number, lat: number) => number; inView?: boolean } = {}) => {
  const jumps: unknown[] = [];
  const map = {
    loaded: () => true, once: () => {}, areTilesLoaded: () => true,
    getBounds: () => ({ contains: () => o.inView ?? true }),
    getTerrain: () => (o.terrain ? {} : null),
    queryTerrainElevation: (p: { lng: number; lat: number }) => (o.terrain ? o.terrain(p.lng, p.lat) : null),
    getCenterElevation: () => 0, getCenterClampedToGround: () => true, setCenterClampedToGround: () => {},
    getCenter: () => ({ lng: 10, lat: 50 }), getZoom: () => 14, getPitch: () => 50, getBearing: () => 0, getMaxPitch: () => 85,
    getCanvas: () => ({ clientWidth: 1280, clientHeight: 800 }),
    getContainer: () => ({ addEventListener: () => {}, removeEventListener: () => {} }),
    jumpTo: (v: unknown) => jumps.push(v),
    getLayer: () => undefined, addLayer: () => {}, removeLayer: () => {},
  };
  return { map: map as unknown as Parameters<typeof attachTour>[0], jumps };
};
const plan = {
  title: "t", subjects: { s: { name: "s", footprint: [[10, 50], [10.01, 50], [10.01, 50.006], [10, 50.006]] } },
  beats: [{ purpose: "see", subject: "s", framing: { fill: 0.8, from: { bearing_deg: 0 } }, motion: { type: "hold" }, timing: { duration_s: 5 } }],
};
const shots = { shots: [{ type: "hold", duration_s: 2, look_at: { lng: 10, lat: 50 }, camera: { range_m: 2000 } }] };

test("a shot script attaches without compiling; a plan compiles with the map's viewport", async () => {
  const a = await attachTour(fakeMap().map, { tour: shots, control: false });
  assert.equal(a.compiled, null);
  assert.equal(a.terrain, null);
  assert.deepEqual(a.warnings, []);
  const b = await attachTour(fakeMap().map, { tour: plan, control: false });
  assert.equal(b.script.shots.length, 1);
  assert.equal(b.compiled!.duration, 5);
  assert.equal(b.terrain, null, "a map without terrain is drawn flat: nothing to wait for");
});

test("a plan compiled over terrain that is not ready says so: 0 from MapLibre, or outside the view", async () => {
  for (const o of [{ terrain: () => 0 }, { terrain: () => 120, inView: false }]) {
    const t = await attachTour(fakeMap(o).map, { tour: plan, control: false });
    assert.ok(t.terrain!.samples > 0);
    assert.equal(t.terrain!.unverified, t.terrain!.samples);
    assert.ok(t.warnings.some((w) => w.startsWith("terrain was not ready")), t.warnings.join());
  }
  const ready = await attachTour(fakeMap({ terrain: () => 120 }).map, { tour: plan, control: false });
  assert.equal(ready.terrain!.unverified, 0);
  assert.deepEqual(ready.warnings.filter((w) => w.startsWith("terrain")), []);
});

test("one of url and tour; a script that cannot be read is refused", async () => {
  await assert.rejects(attachTour(fakeMap().map, { control: false }), /one of url and tour/);
  await assert.rejects(attachTour(fakeMap().map, { tour: { shots: [{ type: "nothing" }] }, control: false }));
});
