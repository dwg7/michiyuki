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
import { type Timeline } from "./index.js";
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
/** The tiles of `tour` (a compiled tour, or any timeline) on `map`, in the order they are first needed. The style must be loaded. */
export declare function tourTiles(map: MapLibreMap, tour: {
    timeline: Timeline;
} | Timeline, options?: TourTilesOptions): TourTile[];
