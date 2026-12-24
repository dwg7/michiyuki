/**
 * `michiyuki/maplibre`: a tour on a MapLibre GL JS map in one call. It wires what a page would otherwise wire by hand: the viewport
 * from the map's canvas, the ground from its terrain (`groundOf`), the compiler or the script reader, the player and the control.
 * MapLibre appears only in types; the map is passed in.
 *
 * The recommended input is a precompiled shot script (`url` or `tour` with `shots`): its heights were read from an elevation model.
 * A director plan (`beats`) is compiled in the page, to try things out: the page's terrain holds only what the current view loaded,
 * and MapLibre answers 0 where it has not, so every height that could not be vouched for is counted and reported, never passed.
 */
import type { Map as MapLibreMap } from "maplibre-gl";
import { ShotControl, type GroundAt, type PlayOptions, type ShotScript, type Tour, type TourHandle, type World } from "./index.js";
import { type RailOptions } from "./track-layer.js";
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
export declare function attachTour(map: MapLibreMap, options: AttachOptions): Promise<MapTour>;
