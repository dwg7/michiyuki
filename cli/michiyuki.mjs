#!/usr/bin/env node
// `michiyuki compile`: a director plan into a checked shot script, ahead of time. The recommended path: the ground comes from an
// elevation model, not from whatever terrain a page has loaded, and what was checked travels with the script (`_check`).
import { readFileSync, writeFileSync } from "node:fs";

import { compilePlan, compileTour, packShotScript, shotScriptOf, TourError } from "../dist/michiyuki.js";
import { demGround } from "./dem.mjs";

const USAGE = `usage: michiyuki compile <plan.json> -o <shots.json> [options]
  --size WxH          the viewport the plan is framed for (default 1280x800)
  --fov <degrees>     the vertical field of view it is framed for (default MapLibre's, 36.87); play with the same one
  --dem <template>    Terrarium elevation tiles (PNG, or lossless WebP), {z}/{x}/{y}: an http(s) address or a file path
  --dem-zoom <z>      their zoom (default 14)
  --dem-shift <m>     how far the page that plays the tour lowers its terrain (default 0)
  --dem-cache <dir>   keep fetched tiles here
  --pack              write the script packed (delta1: the tracks' per-point arrays as integer differences)
Without --dem the heights are not set and the clearance is not checked, and the output says so.`;

const args = process.argv.slice(2);
const fail = (message) => { console.error(message); process.exit(1); };
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  if (i < 0) return fallback;
  const [, value] = args.splice(i, 2);
  if (value === undefined) fail(`${name} needs a value`);
  return value;
};
if (args.shift() !== "compile") fail(USAGE);
const out = opt("-o", opt("--out", ""));
const size = opt("--size", "1280x800").split("x").map(Number);
const fov = opt("--fov", "");
const template = opt("--dem", ""), zoom = Number(opt("--dem-zoom", "14")), shift = Number(opt("--dem-shift", "0")), cache = opt("--dem-cache", "");
const pack = args.includes("--pack");
if (pack) args.splice(args.indexOf("--pack"), 1);
const [planPath, ...rest] = args;
if (!planPath || !out || rest.length || size.length !== 2 || !size.every((v) => v > 0) || !Number.isInteger(zoom) || zoom < 0 || zoom > 22 || !Number.isFinite(shift) || (fov && !(Number(fov) >= 0.1 && Number(fov) <= 150))) fail(USAGE);

const plan = JSON.parse(readFileSync(planPath, "utf8"));
if (!Array.isArray(plan.beats)) fail(`${planPath} is not a director plan (no beats)`);
const dem = template ? demGround({ template, zoom, shift, cache }) : null;
const viewport = { width: size[0], height: size[1], ...(fov ? { fov_deg: Number(fov) } : {}) };
const world = dem ? { ground: dem.ground, isSea: (lng, lat) => { const g = dem.ground(lng, lat); return g !== null && g + shift <= 0.5; } } : {};

// The ground is asked for synchronously: compile and check, read the tiles that were missing, and again until none is.
let tour, check, error;
for (let pass = 0; ; pass++) {
  tour = check = error = undefined;
  try { tour = compileTour(plan, { viewport, world }); check = tour.check(); } catch (e) { error = e; }
  if (!dem || !(await dem.fetchWanted())) break;
  if (pass > 30) fail("the elevation tiles asked for do not settle");
}
if (error instanceof TourError) fail(error.diagnostics.map((d) => `${d.severity} ${d.layer}${d.beat === null ? "" : `, beat ${d.beat + 1}`}: ${d.message}`).join("\n") + "\nnot written");
if (error) throw error;

const notChecked = [...check.notChecked];
if (dem && dem.missing() > 0) notChecked.push(`elevation: ${dem.missing()} tile(s) missing, read as unknown`);
console.log(`${planPath}: ${plan.beats.length} beats -> ${tour.script.shots.length} shots, ${tour.duration.toFixed(1)} s`);
for (const d of tour.diagnostics) console.log(`  ${d.severity} ${d.layer}${d.beat === null ? "" : `, beat ${d.beat + 1}`}: ${d.message}`);
for (const t of check.turning) console.log(`  warning turning, shot ${t.shot + 1}: ${t.bearingRateDps.toFixed(1)} degrees per second`);
for (const d of check.diagnostics) console.log(`  ${d.severity} ${d.check}: ${d.message}`);
console.log(`  not checked: ${notChecked.length ? notChecked.join(", ") : "nothing"}`);

const errors = check.diagnostics.filter((d) => d.severity === "error").length;
if (errors) fail(`not written: ${errors} check error(s)`);
// The shots as the plan compiled them (the reader fills in more), with the checks beside them.
let script = shotScriptOf(plan, { shots: compiledShots() }, planPath);
script._check = { viewport, ground: template ? { zoom, shift_m: shift } : null, notChecked, turning: check.turning, diagnostics: check.diagnostics };
if (pack) script = packShotScript(script);
writeFileSync(out, JSON.stringify(script).replace('"shots":[{', '"shots":[\n{').replaceAll('},{"type"', '},\n{"type"') + "\n");
console.log(`written ${out}`);

function compiledShots() {
  return compilePlan(plan, { ...viewport, ground: world.ground ?? (() => null), isSea: world.isSea ?? (() => false) }).shots;
}
