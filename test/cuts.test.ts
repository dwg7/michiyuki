import assert from "node:assert/strict";
import { test } from "node:test";

import { compileTour, flightStats } from "../src/index.js";

const viewport = { width: 1280, height: 720 };
const M_PER_DEG = 6378137 * (Math.PI / 180);
const eye = (north: number, bearing = 0, pitch = 75) => ({ lng: 142, lat: 43 + north / M_PER_DEG, alt: 3000, bearing, pitch });
const shot = (from: ReturnType<typeof eye> | undefined, to: ReturnType<typeof eye>, duration_s: number) => ({ type: "eye", easing: "linear", duration_s, ...(from ? { from } : {}), to });
const check = (shots: unknown[]) => compileTour({ shots }, { viewport }).check();
const all = (c: ReturnType<typeof check>) => c.flight.shots.find((s) => s.shot === -1)!;

test("a continuous flight at 14 km/s has no cut and is measured at its speed", () => {
  const shots = Array.from({ length: 800 }, (_, i) => shot(i ? undefined : eye(0), eye((i + 1) * 700), 0.05));
  const c = check(shots);
  assert.equal(c.flight.cuts.length, 0);
  assert.ok(Math.abs(all(c).maxSpeed / 14000 - 1) < 0.01, `${all(c).maxSpeed}`);
  assert.deepEqual(c.diagnostics.filter((d) => d.check === "cut"), []);
});

test("a jump between shots is one cut, listed and left out of the speed, however small the speed it would give", () => {
  for (const jump of [100, 1_000_000]) {
    const c = check([shot(eye(0), eye(100), 10), shot(eye(100 + jump), eye(200 + jump), 10)]);
    assert.equal(c.flight.cuts.length, 1);
    assert.ok(Math.abs(c.flight.cuts[0]!.t - 10) < 0.01 && Math.abs(c.flight.cuts[0]!.jump - jump) < 2, JSON.stringify(c.flight.cuts));
    assert.ok(all(c).maxSpeed < 11, `${all(c).maxSpeed}`);
    const [d] = c.diagnostics.filter((x) => x.check === "cut");
    assert.equal(d!.shot, 1);
    assert.equal(d!.from, 10);
  }
});

test("a turn between shots is a cut; a smooth joint is not; under the limits there is none", () => {
  assert.equal(check([shot(eye(0), eye(100), 10), shot(eye(100, 90), eye(200, 90), 10)]).flight.cuts.length, 1);
  assert.equal(check([shot(eye(0), eye(100), 10), { ...shot(eye(100, 20), eye(200, 20), 10), join_s: 4 }]).flight.cuts.length, 0);
  assert.equal(check([shot(eye(0), eye(100), 10), shot(eye(100.5, 0.3), eye(200), 10)]).flight.cuts.length, 0);
});

test("flightStats still cuts by speed when asked to", () => {
  const s = [0, 1, 2].map((t) => ({ t, shot: 0, e: t * 3000, n: 0, up: 0, bearing: 0, pitch: 60, le: 0, ln: 0 }));
  assert.equal(flightStats(s).cuts.length, 0);
  assert.equal(flightStats(s, 2000).cuts.length, 2);
});
