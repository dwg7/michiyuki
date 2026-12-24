/**
 * Which tiles a tour needs, and from which second: so a page can fetch them before they are wanted. The map itself is asked, view by
 * view (`coveringTiles`), with each source chosen for as MapLibre chooses for it:
 *
 * - a raster source rounds its zoom, others take the zoom below; only while a visible layer draws the source at that zoom;
 * - the source of the terrain is loaded at twice its tile size (one zoom coarser), and with each tile come its parent and its ancestor at
 *   zoom 5, which MapLibre needs to know how high the ground reaches.
 *
 * The map is moved through the views and back within one call, so it draws and loads nothing of them; its `move` events do fire.
 */
import type { Map as MapLibreMap } from "maplibre-gl";

import { mapViewOf, sampleTimeline, type Timeline } from "./index.js";

export interface TourTile {
  source: string;
  z: number;
  x: number;
  y: number;
  /** The second of the tour from which it is needed. */
  at: number;
}
export interface TourTilesOptions {
  /**
   * Seconds between the views looked at. Default a frame, 1/60, or more on a tour longer than 100 s (6,000 views): a tile seen for a
   * frame is asked for too, and at 14 km/s a view every 0.1 s misses 6 to 8% of them.
   */
  dt?: number;
  /** Only these sources (default: every tiled source a layer or the terrain uses). */
  sources?: readonly string[];
  /** The field of view the tour is played with, degrees (`PlayOptions.fov_deg`). */
  fov_deg?: number;
}

type Id = { canonical: { z: number; x: number; y: number } };
type TiledSource = { type: string; tileSize: number; minzoom: number; maxzoom: number; roundZoom?: boolean; hasTile?: (id: Id) => boolean; calculateTileZoom?: unknown };
type LayerLike = { source?: string; minzoom?: number; maxzoom?: number; layout?: { visibility?: unknown } };
const TILED = new Set(["raster", "raster-dem", "vector"]);

/** The tiles of `tour` (a compiled tour, or any timeline) on `map`, in the order they are first needed. The style must be loaded. */
export function tourTiles(map: MapLibreMap, tour: { timeline: Timeline } | Timeline, options: TourTilesOptions = {}): TourTile[] {
  const timeline = "timeline" in tour ? tour.timeline : tour, dt = options.dt ?? Math.max(1 / 60, timeline.duration / 6000), fov = options.fov_deg;
  if (!(dt > 0)) throw new Error("tourTiles: dt must be positive");
  const style = map.getStyle(), terrain = map.getTerrain(), first = new Map<string, TourTile>();
  const drawn = new Map<string, LayerLike[]>();
  for (const layer of style.layers as LayerLike[]) if (layer.source && layer.layout?.visibility !== "none") drawn.set(layer.source, [...(drawn.get(layer.source) ?? []), layer]);
  const sources = Object.keys(style.sources).flatMap((id) => {
    const source = map.getSource(id) as unknown as TiledSource | undefined, isTerrain = terrain?.source === id;
    if (!source || !TILED.has(source.type) || (!isTerrain && !drawn.has(id)) || (options.sources && !options.sources.includes(id))) return [];
    return [{ id, source, isTerrain }];
  });
  const need = (source: string, z: number, x: number, y: number, at: number): void => {
    const key = `${source}/${z}/${x}/${y}`;
    if (!first.has(key)) first.set(key, { source, z, x, y, at });
  };
  const height = map.getCanvas().clientHeight, maxPitch = map.getMaxPitch();
  const before = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), elevation: map.getCenterElevation() };
  const clamped = map.getCenterClampedToGround(), fovBefore = map.getVerticalFieldOfView();
  map.setCenterClampedToGround(false);
  if (fov !== undefined) map.setVerticalFieldOfView(fov);
  try {
    const n = Math.max(1, Math.ceil(timeline.duration / dt - 1e-9));
    for (let k = 0; k <= n; k++) {
      const t = Math.min(timeline.duration, k * dt);
      map.jumpTo(mapViewOf(sampleTimeline(timeline, t).camera, height, maxPitch, fov) as Parameters<MapLibreMap["jumpTo"]>[0]);
      const zoom = map.getZoom();
      for (const { id, source, isTerrain } of sources) {
        if (!isTerrain && !drawn.get(id)!.some((l) => zoom >= (l.minzoom ?? 0) && zoom < (l.maxzoom ?? Infinity))) continue;
        const tiles = map.coveringTiles({
          tileSize: isTerrain ? source.tileSize * 2 : source.tileSize, minzoom: source.minzoom, maxzoom: source.maxzoom, roundZoom: isTerrain ? false : source.roundZoom ?? false,
          // What MapLibre also gives its own choice, though the public type leaves it out.
          terrain: (map as unknown as { terrain?: unknown }).terrain, calculateTileZoom: source.calculateTileZoom,
        } as Parameters<MapLibreMap["coveringTiles"]>[0]) as unknown as Id[];
        for (const tile of tiles) {
          if (source.hasTile && !source.hasTile(tile)) continue;
          const { z, x, y } = tile.canonical;
          // A tile found between two views was needed since the view before, at the earliest.
          const at = Math.max(0, t - dt);
          need(id, z, x, y, at);
          if (isTerrain && z > source.minzoom) for (const up of [z - 1, Math.max(source.minzoom, Math.min(z, 5))]) need(id, up, x >> (z - up), y >> (z - up), at);
        }
      }
    }
  } finally {
    if (fov !== undefined) map.setVerticalFieldOfView(fovBefore);
    map.jumpTo(before);
    map.setCenterClampedToGround(clamped);
  }
  return [...first.values()].sort((a, b) => a.at - b.at);
}
