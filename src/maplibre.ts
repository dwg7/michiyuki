/**
 * `michiyuki/maplibre`: a tour on a MapLibre GL JS map in one call. It wires what a page would otherwise wire by hand: the viewport
 * from the map's canvas, the ground from its terrain (`groundOf`), the compiler or the script reader, the player and the control.
 * MapLibre appears only in types; the map is passed in.
 *
 * The recommended input is a precompiled shot script (`url` or `tour` with `shots`): its heights were read from an elevation model.
 * A director plan (`beats`) is compiled in the page, to try things out: the page's terrain holds only what the current view loaded,
 * and MapLibre answers 0 where it has not, so every height that could not be vouched for is counted and reported, never passed.
 */
import type { IControl, Map as MapLibreMap } from "maplibre-gl";

import {
  cameraOfMapView, compileTour, groundOf, isShotControlEvent, parseShotScript, playShots, ShotControl, timelineOnMap, zoomWarning, type Timeline,
  tourTrack, type DirectorPlan, type GroundAt, type PlayOptions, type Shot, type ShotScript, type Tour, type TourHandle, type World,
} from "./index.js";
import { TrackLayer, type RailOptions } from "./track-layer.js";

export { TrackLayer, railsOf, type RailOptions, type Rails } from "./track-layer.js";
export { watchTiles } from "./tile-watch.js";
export { TileControl, type TileControlOptions } from "./tile-control.js";
export { coarseGround, tilesAlong, type CoarseGround, type CoarseGroundOptions } from "./coarse-ground.js";
export { tourTiles, type TourTile, type TourTilesOptions } from "./tour-tiles.js";

export interface AttachOptions {
  /** Where to fetch the tour from (JSON: a shot script or a director plan). Exactly one of `url` and `tour`. */
  url?: string;
  /** The tour itself. */
  tour?: unknown;
  /** The control's corner (default "top-right"); false: none. */
  control?: Parameters<MapLibreMap["addControl"]>[1] | false;
  /** The ground, when the page knows it better than the map's terrain (it is then trusted as given). */
  groundAt?: GroundAt;
  /** What else is known about the world when a plan is compiled (`isSea`, `top`, `hasData`). */
  world?: Omit<World, "ground">;
  /** The path to be traveled and traveled, as rails in the map: true shows it from the start (the control's button toggles it). */
  path?: boolean | RailOptions;
  /** Passed to the player (`onShot`, `onEnd`, `onAhead`, `rate`, `fov_deg`, ...). */
  play?: Omit<PlayOptions, "groundAt" | "onFrame"> & Pick<PlayOptions, "onFrame">;
}

/** What a plan compiled in the page could not vouch for. */
export interface TerrainReport {
  /** Ground heights the compiler asked for. */
  samples: number;
  /** Those read where the terrain was unknown, outside the view, still loading, or answered exactly 0 over terrain. */
  unverified: number;
}

export interface MapTour {
  /** The tour's script (compiled from the plan when one was given). */
  readonly script: ShotScript;
  /** The compiled tour (reports, diagnostics, `check()`) when a plan was given; null for a shot script. */
  readonly compiled: Tour | null;
  /** For a plan compiled over terrain: what was not ready; null otherwise. */
  readonly terrain: TerrainReport | null;
  /** In words, what the page should know before trusting the camera (empty: nothing to say). */
  readonly warnings: readonly string[];
  readonly control: ShotControl | null;
  /** Shows or hides the path. */
  showPath(shown: boolean): void;
  /** Plays from the current view; returns the player's handle. */
  play(): TourHandle;
  stop(): void;
  /** Waits for the map to be idle and compiles the plan again (for a shot script: reads it again). */
  recompile(): Promise<void>;
  /** Stops and removes the control. */
  remove(): void;
}

const idle = (map: MapLibreMap): Promise<void> => (map.loaded() ? Promise.resolve() : new Promise((resolve) => { map.once("idle", () => resolve()); }));

/** The map's ground, counting the heights it cannot vouch for. */
function countedGround(map: MapLibreMap, report: TerrainReport): GroundAt {
  const ground = groundOf(map);
  const bounds = map.getBounds(), ready = map.areTilesLoaded();
  return (lng, lat) => {
    const h = ground(lng, lat);
    report.samples++;
    if (h === null || h === 0 || !ready || !bounds.contains([lng, lat])) report.unverified++;
    return h;
  };
}

export async function attachTour(map: MapLibreMap, options: AttachOptions): Promise<MapTour> {
  if ((options.url === undefined) === (options.tour === undefined)) throw new Error("attachTour: give one of url and tour");
  const control = options.control === false ? null : new ShotControl();
  if (control) {
    map.addControl(control as IControl, options.control || "top-right");
    control.show({ kind: "loading" });
  }
  const fov = options.play?.fov_deg; // a plan is framed for it too
  let input: unknown;
  let script!: ShotScript, compiled: Tour | null = null, terrain: TerrainReport | null = null;
  let warnings: string[] = [];
  let handle: TourHandle | null = null;

  const build = async (): Promise<void> => {
    await idle(map);
    warnings = [];
    compiled = null;
    terrain = null;
    if (typeof input === "object" && input !== null && "beats" in input) {
      const canvas = map.getCanvas();
      const hasTerrain = !!map.getTerrain();
      let ground: GroundAt | undefined = options.groundAt;
      if (!ground && hasTerrain) ground = countedGround(map, (terrain = { samples: 0, unverified: 0 }));
      const c = map.getCenter();
      compiled = compileTour(input as DirectorPlan, {
        viewport: { width: canvas.clientWidth, height: canvas.clientHeight, fov_deg: fov },
        world: { ...options.world, ground: ground ? (lng, lat) => ground!(lng, lat) ?? null : () => 0 },
        start: cameraOfMapView({ lng: c.lng, lat: c.lat, zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() }, canvas.clientHeight, fov === undefined ? undefined : map.getVerticalFieldOfView()),
      });
      script = compiled.script;
      warnings.push(...compiled.diagnostics.map((d) => `${d.layer}${d.beat === null ? "" : `, beat ${d.beat + 1}`}: ${d.message}`));
      if (terrain && terrain.unverified > 0) warnings.push(`terrain was not ready when the plan was compiled: ${terrain.unverified} of ${terrain.samples} ground heights are unverified (recompile() after it has loaded, or compile ahead of time)`);
    } else {
      const parsed = parseShotScript(input);
      script = parsed;
      warnings.push(...parsed.warnings);
    }
  };

  const layer = new TrackLayer();
  let pathShown = options.path !== undefined && options.path !== false;
  /** Lays the rails of the tour as it would play from the current view. */
  const lay = (): void => {
    const { timeline, restore } = timelineOnMap(map, script, options.groundAt, fov);
    restore();
    layer.setTrack(tourTrack(timeline), typeof options.path === "object" ? options.path : undefined);
  };
  const showPath = (shown: boolean): void => {
    pathShown = shown;
    if (shown) {
      if (!handle) { lay(); layer.setTime(0); }
      if (!map.getLayer(layer.id)) map.addLayer(layer);
    } else if (map.getLayer(layer.id)) map.removeLayer(layer.id);
    control?.setPath(shown);
  };
  const warnZoom = (timeline: Timeline): void => {
    const message = zoomWarning(timeline, map.getCanvas().clientHeight, map.getMaxZoom?.(), undefined, fov);
    if (message && !warnings.includes(message)) warnings.push(message);
  };
  const timelineNow = (): Timeline => { const laid = timelineOnMap(map, script, options.groundAt, fov); laid.restore(); return laid.timeline; };
  const length = (): number => script.shots.reduce((sum, shot) => sum + shot.duration_s, 0);
  const ready = (): void => control?.show({ kind: "ready", count: script.shots.length, duration: length() });
  const stop = (): void => { handle?.(); };

  const play = (): TourHandle => {
    stop();
    if (pathShown) lay(); // from the view this play starts at
    let index = 0;
    const extra = options.play ?? {};
    const ground = options.groundAt;
    const started = playShots(map, script, {
      ...extra,
      ...(ground ? { groundAt: ground } : {}),
      rate: extra.rate ?? control?.rate ?? 1,
      ignoreInput: (event) => isShotControlEvent(event) || (extra.ignoreInput?.(event) ?? false),
      onShot: (i: number, shot: Shot) => { index = i; extra.onShot?.(i, shot); },
      onFrame: (time, duration) => {
        control?.show({ kind: "playing", index, count: script.shots.length, type: script.shots[index]!.type, time, duration, rate: handle?.rate() ?? 1 });
        layer.setTime(time);
        extra.onFrame?.(time, duration);
      },
      onEnd: (reason) => {
        handle = null;
        control?.show(reason === "done" ? { kind: "done", duration: started.duration } : { kind: reason, time: started.time(), duration: started.duration });
        extra.onEnd?.(reason);
      },
    });
    handle = started;
    return started;
  };

  if (control) {
    control.onButton = () => { if (handle) stop(); else play(); };
    control.onSeek = (fraction) => handle?.seek(fraction * handle.duration);
    control.onRate = (rate) => handle?.setRate(rate);
    control.onPath = (shown) => showPath(shown);
  }
  try {
    if (options.url !== undefined) {
      const response = await fetch(options.url);
      if (!response.ok) throw new Error(`${options.url}: HTTP ${response.status}`);
      input = await response.json();
    } else input = options.tour;
    await build();
    // The player reads the script against the map; a script it cannot play fails here, not at the first press.
    warnZoom(timelineNow());
  } catch (error) {
    control?.show({ kind: "error", message: error instanceof Error ? error.message : String(error) });
    throw error;
  }
  ready();
  showPath(pathShown);

  return {
    get script() { return script; },
    get compiled() { return compiled; },
    get terrain() { return terrain; },
    get warnings() { return warnings; },
    control,
    showPath,
    play,
    stop,
    async recompile() { stop(); control?.show({ kind: "loading" }); await build(); warnZoom(timelineNow()); ready(); showPath(pathShown); },
    remove() { stop(); showPath(false); if (control) map.removeControl(control as IControl); },
  };
}
