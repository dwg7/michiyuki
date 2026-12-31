import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { compileTour, type DirectorPlan } from "../src/index.js";

const plan = (): DirectorPlan => JSON.parse(readFileSync("examples/plans/nemuro-wakkanai.json", "utf8")) as DirectorPlan;
/** Made-up ground: hills to 1,200 m. */
const ground = (lng: number, lat: number): number => 600 + 600 * Math.sin(lng * 40) * Math.cos(lat * 35);

test("Nemuro to Wakkanai holds every stop, on a wide and a tall screen, over flat ground and hills", () => {
  // The site plays it at a wider field of view on a tall screen.
  for (const viewport of [{ width: 1280, height: 720 }, { width: 375, height: 812, fov_deg: 53.12 }]) for (const g of [() => 0, ground]) {
    const tour = compileTour(plan(), { viewport, world: { ground: g } });
    assert.deepEqual(tour.diagnostics.map((d) => d.message), []);
    assert.ok(Math.abs(tour.duration - 40) <= 0.05);
    assert.deepEqual(tour.reports[0]!.stops!.map((s) => s.name), ["shiretoko", "abashiri", "soya", "wakkanai"]);
    assert.ok(tour.reports[0]!.min_clearance_m! >= 300, `${tour.reports[0]!.min_clearance_m} m over the ground`);
  }
});

test("the plan and the site name the source of its line", () => {
  assert.match(plan().intent ?? "", /Global Map Japan, \(c\) Geospatial Information Authority of Japan/);
  const site = readFileSync("site/src/main.js", "utf8");
  assert.match(site, /COAST_CREDIT = .*Global Map Japan © .*Geospatial Information Authority of Japan/);
  assert.match(site, /tour: nemuroWakkanai, line: "coast", attribution: COAST_CREDIT/);
});
