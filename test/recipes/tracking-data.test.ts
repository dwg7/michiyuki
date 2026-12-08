import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { planOf } from "./helpers.js";

const GEOJSON = "examples/data/chuo-line-kanda-tokyo.geojson";
const geojson = (): { type: string; attribution?: string; license?: string; license_url?: string; features: Array<{ type: string; properties: Record<string, unknown>; geometry: { type: string; coordinates: Array<[number, number]> } }> } =>
  JSON.parse(readFileSync(GEOJSON, "utf8"));

test("tracking data: the line is a GeoJSON file that says where it comes from", () => {
  const g = geojson();
  assert.equal(g.type, "FeatureCollection");
  assert.equal(g.features.length, 1);
  const f = g.features[0]!;
  assert.equal(f.geometry.type, "LineString");
  assert.ok(f.geometry.coordinates.length >= 2);
  for (const [lng, lat] of f.geometry.coordinates) assert.ok(lng > 139.7 && lng < 139.8 && lat > 35.6 && lat < 35.7, `${lng},${lat} is not by Tokyo Station`);
  // Open data with a license of its own, kept in the file: who made it, under what, and which OpenStreetMap ways it was traced from.
  assert.match(g.attribution ?? "", /© OpenStreetMap contributors/);
  assert.match(g.license ?? "", /ODbL/);
  assert.equal(g.license_url, "https://opendatacommons.org/licenses/odbl/1-0/");
  assert.ok(Array.isArray(f.properties.osm_ways) && (f.properties.osm_ways as unknown[]).length >= 1, "the OpenStreetMap ways it was traced from");
});

test("tracking data: the plan's line is the file's, so the two cannot drift", () => {
  const plan = planOf("tracking");
  const path = Object.values(plan.lines!)[0]!.path;
  assert.deepEqual(path, geojson().features[0]!.geometry.coordinates);
});

test("tracking data: the page names OpenStreetMap for the tracking recipe, and only for it", () => {
  const html = readFileSync("examples/recipes.html", "utf8");
  const recipes = html.split("\n").filter((l) => /^\s*\{ id: "/.test(l));
  assert.ok(recipes.length >= 8, "the recipes are listed one to a line");
  const credited = recipes.filter((l) => l.includes("attribution:"));
  assert.equal(credited.length, 1, "one recipe carries an attribution");
  assert.match(credited[0]!, /id: "tracking"/);
  assert.match(credited[0]!, /© OpenStreetMap/);
  assert.match(credited[0]!, /https:\/\/www\.openstreetmap\.org\/copyright/);
  // The page shows what the chosen recipe carries, and clears it for the next one.
  assert.match(html, /recipe\.attribution/);
});
