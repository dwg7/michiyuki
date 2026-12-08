import assert from "node:assert/strict";
import { test } from "node:test";

import { packShotScript, parseShotScript, unpackShotScript } from "../src/index.js";

/** A track whose values sit on the packing's quanta, so the round trip is exact. */
const track = (points: number) => {
  const path: Array<[number, number, number]> = [];
  const speeds_mps: number[] = [];
  const leads_m: number[] = [];
  const drops_m: number[] = [];
  const t: number[] = [];
  const s: number[] = [];
  let lng = 141.6923735, lat = 42.7739275, alt = 18.125;
  for (let k = 0; k < points; k++) {
    path.push([+lng.toFixed(7), +lat.toFixed(7), +alt.toFixed(3)]);
    speeds_mps.push(k < points / 2 ? 12800 : 9000);
    leads_m.push(+(300 - k * 0.01).toFixed(2));
    drops_m.push(+(100 + k * 0.02).toFixed(2));
    t.push(+(k * 0.031).toFixed(3));
    s.push(+(k * 4.25).toFixed(2));
    lng += 0.0000377; lat -= 0.0000123; alt += 0.152;
  }
  return {
    type: "track", intent: "a long climb", duration_s: 60,
    path, offset_m: 0, alt_m: 100, lead_m: 300, leads_m, drops_m, speeds_mps,
    timing: { t, s },
  };
};

const script = (points: number) => ({
  _note: "a test script",
  shots: [
    { type: "hold", intent: "look", look_at: { lng: 141.69, lat: 42.77 }, duration_s: 3 },
    track(points),
  ],
});

test("a packed script parses to the same shots as the script it packs", () => {
  const plain = script(500);
  const packed = packShotScript(plain);
  assert.equal(packed.packed, "delta1");
  assert.deepEqual(parseShotScript(packed).shots, parseShotScript(plain).shots);
});

test("packing and unpacking are inverse on the script as written", () => {
  const plain = script(50);
  assert.deepEqual(unpackShotScript(packShotScript(plain)), plain);
  assert.equal("packed" in (plain as Record<string, unknown>), false, "the input is not changed");
});

test("packed arrays are integers, the first whole, the rest differences", () => {
  const packed = packShotScript(script(4)) as { shots: Array<Record<string, unknown>> };
  const shot = packed.shots[1]!;
  const path = shot.path as number[][];
  assert.ok(path.every((p) => p.every((v) => Number.isInteger(v))));
  assert.equal(path[0]![0], 1416923735);
  assert.equal(path[1]![0], 377);
  assert.deepEqual((shot.speeds_mps as number[]).slice(0, 3), [12800, 0, -3800]);
});

test("a long track packs to a fraction of its written size", () => {
  const plain = script(20000);
  const packed = packShotScript(plain);
  const a = JSON.stringify(plain).length, b = JSON.stringify(packed).length;
  assert.ok(b < a * 0.45, `packed ${b} bytes against plain ${a}`);
});

test("an unknown packing, and a packed value that is not an integer, are refused", () => {
  assert.throws(() => parseShotScript({ packed: "delta2", shots: [] }), /unknown packing/);
  const packed = packShotScript(script(4)) as { shots: Array<Record<string, unknown>> };
  (packed.shots[1]!.path as number[][])[1]![0] = 1.5;
  assert.throws(() => parseShotScript(packed), /packed values are integers/);
  assert.throws(() => packShotScript(packed), /already packed/);
});
