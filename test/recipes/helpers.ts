import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { compileTour, type DirectorPlan, type Tour } from "../../src/index.js";

export const viewport = { width: 1280, height: 800 };
/** Flat ground, land everywhere, data everywhere: the checks that need the world can be made, and none can fail for the world's sake. */
export const world = { ground: (): number => 0, isSea: (): boolean => false, hasData: (): boolean => true };

export const planOf = (recipe: string): DirectorPlan => JSON.parse(readFileSync(`examples/plans/recipes/${recipe}.json`, "utf8")) as DirectorPlan;
export const tourOf = (recipe: string): Tour => compileTour(planOf(recipe), { viewport, world });

const RAD = Math.PI / 180;
export interface Place { e: number; n: number; up: number }

/** Where the camera is at second `t`, metres east, north and up of its look-at point. */
export function place(tour: Tour, t: number): Place {
  const c = tour.sample(t).camera;
  const h = c.distance * Math.sin(c.pitch * RAD), v = c.distance * Math.cos(c.pitch * RAD);
  return { e: -h * Math.sin(c.bearing * RAD), n: -h * Math.cos(c.bearing * RAD), up: (c.elevation ?? 0) + v };
}

export const between = (a: Place, b: Place): number => Math.hypot(a.e - b.e, a.n - b.n, a.up - b.up);

/** How far the camera moves between two seconds, metres. */
export const moved = (tour: Tour, t0: number, t1: number): number => between(place(tour, t0), place(tour, t1));

/** The seconds at which each beat starts, and the tour's end. */
export function starts(tour: Tour): number[] {
  const out = [0];
  for (const r of tour.reports) out.push(out[out.length - 1]! + r.duration_s!);
  return out;
}

/**
 * What every recipe promises: the checks that can be made were made and found nothing, no cut and no turning past the limit, and the
 * camera is at the same place on both sides of every joint (a joint is a stop, never a jump).
 */
export function assertClean(tour: Tour, known: { pitchSnaps?: number[] } = {}): void {
  const check = tour.check();
  assert.deepEqual(tour.diagnostics, []);
  assert.deepEqual(check.notChecked, [], "every check that this recipe needs was made");
  // Joints where the compiled script is known to snap in pitch (shot numbers from 0).
  const snaps = known.pitchSnaps ?? [];
  assert.deepEqual(check.diagnostics.map((d) => [d.check, d.shot]), snaps.map((k) => ["cut", k]));
  assert.deepEqual(check.turning, []);
  assert.deepEqual(check.flight.cuts.map((c) => c.shot), snaps);
  const t = starts(tour);
  // A jump is a move the eye would see: more than 0.2% of the camera's distance (the compiler rounds a radius to the metre).
  for (const s of t.slice(1, -1)) assert.ok(moved(tour, s - 1e-3, s + 1e-3) < 0.002 * tour.sample(s).camera.distance, `no jump at ${s} s`);
}

/** Where the camera stands at second `t`, metres east, north and up of a fixed origin (the first second's look-at point), for the shots that move the look-at point (an `eye` stands and looks). */
export function standing(tour: Tour, t: number): Place {
  const o = tour.sample(0).camera, c = tour.sample(t).camera, p = place(tour, t);
  return { e: (c.lng - o.lng) * 111_320 * Math.cos(o.lat * RAD) + p.e, n: (c.lat - o.lat) * 111_000 + p.n, up: p.up };
}

/** The most the page's map can pitch (`maxPitch` in examples/recipes.html): more is clamped there without a word. */
export const PAGE_MAX_PITCH = 85;

/**
 * How far an `eye` that stands may seem to drift: the look-at point is 2 km out, and degrees of longitude and latitude become metres
 * here by a flat-earth rule that is 0.3% off at that range (5 m). The camera is 1000 m up: 10 m is not seen.
 */
export const STAND_TOLERANCE_M = 10;
