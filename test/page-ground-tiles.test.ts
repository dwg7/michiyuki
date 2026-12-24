import assert from "node:assert/strict";
import { test } from "node:test";

import { compileTour } from "../src/index.js";
import { coarseGround, tilesAlong, tourTiles } from "../src/maplibre.js";

// 570 km of coast, roughly north-west along the 44th parallel.
const line: Array<[number, number]> = Array.from({ length: 200 }, (_, k) => [145.6 - (4 * k) / 199 , 43.3 + (2.2 * k) / 199 + 0.1 * Math.sin(k / 5)]);
const SIZE = 16;
/** A tile whose every pixel is `metres`, in Terrarium's way of writing. */
const flat = (metres: number) => { const v = metres + 32768; return { size: SIZE, data: Array.from({ length: SIZE * SIZE * 4 }, (_, i) => [Math.floor(v / 256), Math.floor(v) % 256, (v % 1) * 256, 255][i % 4]!) }; };
const bytes = (url: string): ArrayBuffer => new TextEncoder().encode(url).slice().buffer;
const urlOf = (b: ArrayBuffer): string => new TextDecoder().decode(b);

test("coarse ground: a 570 km coast takes 15 tiles at most, at zoom 8 or finer, and answers all along it", async () => {
  assert.ok(tilesAlong(line, 8, 10_000).length <= 15, `${tilesAlong(line, 8, 10_000).length} tiles at zoom 8`);
  let asked = 0;
  const g = await coarseGround(line, { tiles: "dem/{z}/{x}/{y}", load: async (u) => { asked++; return bytes(u); }, decode: async () => flat(123.5) });
  assert.ok(g.zoom >= 8 && asked <= 15 && g.asked.length === asked, `${asked} tiles at zoom ${g.zoom}`);
  assert.deepEqual(g.missing, []);
  for (const [lng, lat] of line) for (const d of [-0.08, 0, 0.08]) assert.equal(g.ground(lng, lat + d), 123.5);
  assert.equal(g.ground(0, 0), null, "far from the line it is not known");
});

test("coarse ground: a tile that was not had is null, never 0", async () => {
  const lost = tilesAlong(line, 8, 10_000).filter((_, k) => k % 3 === 0);
  for (const how of ["load", "decode"] as const) {
    const at = (u: string): boolean => lost.includes(u.replace("dem/", ""));
    const g = await coarseGround(line, { tiles: "dem/{z}/{x}/{y}", maxzoom: 8,
      load: async (u) => { if (how === "load" && at(u)) throw new Error("HTTP 404"); return bytes(u); },
      decode: async (b) => (how === "decode" && at(urlOf(b)) ? { size: SIZE, data: [] } : flat(50)) });
    assert.deepEqual([...g.missing].sort(), [...lost].sort());
    let none = 0;
    for (const [lng, lat] of line) { const h = g.ground(lng, lat); assert.ok(h === null || h === 50); if (h === null) none++; }
    assert.ok(none > 0 && none < line.length);
  }
});

test("coarse ground: heights are read between pixels, in both encodings", async () => {
  // Height = the column: 0 at the west edge's pixel, 15 at the east's.
  const slope = (mapbox: boolean) => ({ size: SIZE, data: Array.from({ length: SIZE * SIZE * 4 }, (_, i) => {
    const x = (i >> 2) % SIZE, v = mapbox ? (x + 10000) * 10 : x + 32768;
    return (mapbox ? [v >> 16, (v >> 8) & 255, v & 255, 255] : [v >> 8, v & 255, 0, 255])[i % 4]!;
  }) });
  for (const encoding of ["terrarium", "mapbox"] as const) {
    const g = await coarseGround([[1, 1]], { tiles: "{z}/{x}/{y}", encoding, minzoom: 4, maxzoom: 4, margin_m: 1, load: async (u) => bytes(u), decode: async () => slope(encoding === "mapbox") });
    const lng = (c: number): number => ((8 + (c + 0.5) / SIZE) / 16) * 360 - 180;
    assert.ok(Math.abs(g.ground(lng(3), 1)! - 3) < 1e-3 && Math.abs(g.ground(lng(3.5), 1)! - 3.5) < 1e-3);
  }
});

test("the tiles of a tour: each source as MapLibre asks for it, timed, and the map put back", () => {
  const view = { lng: 10, lat: 50, zoom: 9, pitch: 0, bearing: 0 };
  let clamped = true, fov = 36.87;
  const asked: Array<{ tileSize: number; roundZoom: boolean }> = [], jumps: unknown[] = [];
  const sources: Record<string, object> = {
    photo: { type: "raster", tileSize: 256, minzoom: 0, maxzoom: 14, roundZoom: true, hasTile: (id: { canonical: { y: number } }) => id.canonical.y !== 7 },
    dem: { type: "raster-dem", tileSize: 256, minzoom: 2, maxzoom: 11 }, unused: { type: "raster", tileSize: 256, minzoom: 0, maxzoom: 5 }, geo: { type: "geojson" },
  };
  const map = {
    getStyle: () => ({ sources, layers: [{ id: "p", source: "photo" }, { id: "g", source: "geo" }, { id: "u", source: "unused", layout: { visibility: "none" } }] }),
    getSource: (id: string) => sources[id], getTerrain: () => ({ source: "dem" }), getCanvas: () => ({ clientHeight: 720 }), getMaxPitch: () => 85,
    getCenter: () => ({ lng: view.lng, lat: view.lat }), getZoom: () => view.zoom, getPitch: () => view.pitch, getBearing: () => view.bearing, getCenterElevation: () => 0,
    getCenterClampedToGround: () => clamped, setCenterClampedToGround: (c: boolean) => { clamped = c; }, getVerticalFieldOfView: () => fov, setVerticalFieldOfView: (f: number) => { fov = f; },
    jumpTo: (o: { center: [number, number] | { lng: number; lat: number }; zoom: number }) => { jumps.push(o); const c = o.center; [view.lng, view.lat] = Array.isArray(c) ? c : [c.lng, c.lat]; view.zoom = o.zoom; },
    // One tile under the centre, at zoom 10; and one with y 7, outside the photo's bounds.
    coveringTiles: (o: { tileSize: number; roundZoom: boolean }) => { asked.push(o); return [{ canonical: { z: 10, x: Math.floor(((view.lng + 180) / 360) * 1024), y: 340 } }, { canonical: { z: 10, x: 1, y: 7 } }]; },
  } as unknown as Parameters<typeof tourTiles>[0];
  const tour = compileTour({ shots: [{ type: "traverse", duration_s: 10, easing: "linear", from_look_at: { lng: 10, lat: 50 }, to_look_at: { lng: 12, lat: 50 }, camera: { range_m: 9000, pitch: 40, bearing: 0 } }] }, { viewport: { width: 1280, height: 720 } });
  const tiles = tourTiles(map, tour, { fov_deg: 50, dt: 0.1 });
  assert.ok(asked.some((a) => a.tileSize === 256 && a.roundZoom) && asked.some((a) => a.tileSize === 512 && !a.roundZoom), "the terrain's source is asked for at twice its tile size");
  assert.deepEqual([...new Set(tiles.map((t) => t.source))].sort(), ["dem", "photo"]);
  assert.ok(!tiles.some((t) => t.source === "photo" && t.y === 7), "outside the source's bounds");
  for (const z of [10, 9, 5]) assert.ok(tiles.some((t) => t.source === "dem" && t.z === z), `the terrain's tile at zoom ${z}`);
  assert.ok(!tiles.some((t) => t.source === "photo" && t.z !== 10));
  for (const t of tiles.filter((q) => q.source === "photo")) {
    // The tile's west edge is reached at a time read off the traverse; listed then or up to two samples before.
    const reached = Math.max(0, (((t.x / 1024) * 360 - 180 - 10) / 2) * 10);
    assert.ok(t.at <= reached + 1e-6 && t.at >= reached - 0.2 - 1e-6, `${t.x}: ${t.at} against ${reached}`);
  }
  assert.ok(tiles.every((t, k) => !k || tiles[k - 1]!.at <= t.at));
  assert.deepEqual([view.lng, view.lat, view.zoom, clamped, fov], [10, 50, 9, true, 36.87]);
});
