import assert from "node:assert/strict";
import { test } from "node:test";

import { compileTour, describeTiles, tourTrack } from "../src/index.js";
import { TileControl } from "../src/maplibre.js";
import { watchTiles } from "../src/tile-watch.js";
import { railsOf } from "../src/track-layer.js";

test("tiles: waiting improves the picture; failures do not", () => {
  assert.deepEqual([describeTiles({ waiting: 14 }).improving, describeTiles({ waiting: 0, failed: 3 }).improving], [true, false]);
  assert.match(describeTiles({ waiting: 1 }).title, /^1 tile loading/);
  assert.match(describeTiles({ waiting: 0, failed: 3 }).title, /will not change the picture · 3 tiles failed/);
  assert.equal(describeTiles({ waiting: Number.NaN }).waiting, 0);
});

test("tiles are counted from the map's events; a tile errored without an event is counted as failed", () => {
  const on = new Map<string, (e: unknown) => void>(), seen: string[] = [];
  const stop = watchTiles({ on: (t: string, f: (e: unknown) => void) => on.set(t, f), off: (t: string) => on.delete(t) } as unknown as Parameters<typeof watchTiles>[0], (s) => seen.push(`${s.waiting}/${s.failed}`));
  const a = { state: "loading" }, b = { state: "loading" }, c = { state: "loading" };
  for (const tile of [a, b, c]) on.get("dataloading")!({ tile });
  on.get("data")!({ tile: a });
  on.get("error")!({ tile: b });
  c.state = "errored";
  on.get("render")!({});
  assert.deepEqual(seen, ["0/0", "1/0", "2/0", "3/0", "2/0", "1/1", "0/2"]);
  stop();
  assert.equal(on.size, 0);
});

/** As much of the DOM as the tile control touches. */
class FakeElement {
  className = "";
  dataset: Record<string, string> = {};
  style: Record<string, string> = {};
  children: FakeElement[] = [];
  textContent: string | null = null;
  title = "";
  attrs: Record<string, string> = {};
  removed = false;
  append(...kids: FakeElement[]): void { this.children.push(...kids); }
  setAttribute(name: string, value: string): void { this.attrs[name] = value; }
  remove(): void { this.removed = true; }
}
(globalThis as { document?: unknown }).document = { createElement: () => new FakeElement() };

/** A map as an event registry, as in the watchTiles test above. */
const fakeTileMap = () => {
  const on = new Map<string, (e: unknown) => void>();
  return { on, map: { on: (t: string, f: (e: unknown) => void) => on.set(t, f), off: (t: string) => on.delete(t) } };
};
type FakeMap = Parameters<InstanceType<typeof TileControl>["onAdd"]>[0];
const countOf = (root: FakeElement): string | null => root.children[0]!.children[1]!.textContent;

test("the tile control counts the map's tiles on its own, and adds a host's own numbers to them", () => {
  const { on, map } = fakeTileMap();
  const control = new TileControl();
  const root = control.onAdd(map as unknown as FakeMap) as unknown as FakeElement;
  assert.equal(countOf(root), "▦ 0"); // the watch reports at once
  const a = { state: "loading" }, b = { state: "loading" };
  for (const tile of [a, b]) on.get("dataloading")!({ tile });
  assert.equal(countOf(root), "▦ 2");
  assert.match(root.title, /^2 tiles loading/);
  on.get("data")!({ tile: a });
  assert.equal(countOf(root), "▦ 1");
  control.tiles({ waiting: 3, failed: 1 }); // the host's own tiles, outside the map's sources: summed, not double-counted
  assert.equal(countOf(root), "▦ 4 ⚠ 1");
  control.tiles(null);
  assert.equal(countOf(root), "▦ 1");
  control.onRemove();
  assert.equal(on.size, 0);
  assert.ok(root.removed);
});

test("the tile control with watch: false shows only the host's numbers, and nothing before they come", () => {
  const { on, map } = fakeTileMap();
  const control = new TileControl({ watch: false });
  const root = control.onAdd(map as unknown as FakeMap) as unknown as FakeElement;
  assert.equal(root.style.display, "none");
  on.get("dataloading")?.({ tile: { state: "loading" } }); // no listener was registered
  assert.equal(root.style.display, "none");
  control.tiles({ waiting: 2 });
  assert.equal(countOf(root), "▦ 2");
  control.tiles(null);
  assert.equal(root.style.display, "none");
  control.onRemove();
});

const follow = compileTour({
  title: "t", subjects: {}, lines: { road: { name: "road", path: [[10, 50], [10, 50.03]] } },
  beats: [{ purpose: "along", subject: "road", framing: { height_m: 200, pitch_deg: 60 }, motion: { type: "follow", line: "road" } }],
}, { viewport: { width: 1280, height: 800 }, world: { ground: () => 0 } });

test("the track is where the camera will be: behind the gaze, at its height, from start to end", () => {
  const track = tourTrack(follow.timeline);
  assert.equal(track[0]!.t, 0);
  assert.equal(track.at(-1)!.t, follow.duration);
  const lead = (200 * Math.tan((60 * Math.PI) / 180)) / 111319.49;
  for (const p of [track[0]!, track[Math.floor(track.length / 2)]!]) {
    assert.ok(Math.abs(p.look.lat - p.lat - lead) < 5e-5, `${p.look.lat - p.lat}`);
    assert.ok(Math.abs(p.up - 200) < 1);
  }
});

test("rails are laid along a moving track, below the camera, and none for a camera at rest", () => {
  const rails = railsOf(tourTrack(follow.timeline));
  assert.ok(rails.vertices.length > 0 && rails.vertices.length % 24 === 0);
  const metre = 1 / (40075016.7 * Math.cos((50.01 * Math.PI) / 180));
  assert.ok(Math.abs(rails.vertices[2]! / metre - 100) < 2, "half way down from 200 m");
  const still = tourTrack(follow.timeline).slice(0, 1);
  assert.equal(railsOf([...still, { ...still[0]!, t: 5 }]).vertices.length, 0);
});
