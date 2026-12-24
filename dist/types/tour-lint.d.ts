/**
 * E044: the tour linter's frame checks (documents/director.md, Translation step 1), before a tour plays. No DOM, no map.
 *
 * Every `dt` seconds of the player's own timeline the camera is placed as MapLibre places it (`cameraModel`, the same model the tile
 * selection uses) and checked:
 *
 * - **clearance**: the camera's height above the ground under it. The ground is the caller's `ground(lng, lat, zoom)`, which the linter
 *   builds with the demo's `groundOf` (ground.ts, D32) at the frame's zoom. Unknown ground is not safe ground: a frame whose ground is
 *   unknown is reported, never passed.
 * - **data edge**: whether the point the camera looks at has data, and the share of the land the frame shows that has data (rays
 *   through a grid of screen points, cast onto the look-at point's height, cut at `maxDistance`). The sea is not missing data (there are
 *   no splats on water): with `isSea`, sea points are left out and counted apart.
 *
 * The tile demand (deadlines, late tiles) is the other half of the linter, in scripts/measure-tour-demand.ts (E028).
 */
import { type View } from "./camera.js";
import { type Timeline } from "./shot-player.js";
export interface LintOptions {
    width: number;
    height: number;
    /** Vertical field of view, degrees (default: MapLibre's, 36.87). */
    fov_deg?: number | undefined;
    /** Seconds between checked frames (default 0.1, as director.md asks). */
    dt?: number;
    /** The ground at a point as the map would have it at `zoom` (null: unknown). */
    ground: (lng: number, lat: number, zoom: number) => number | null;
    /** Whether the tileset has data at a point. */
    hasData: (lng: number, lat: number) => boolean;
    /**
     * Whether a point is sea (or other water at sea level). Dorayaki has no splats on water, so the sea is not missing data: the data edge
     * counts land only. Without it every point is land.
     */
    isSea?: (lng: number, lat: number) => boolean;
    /** Below this the demo's clearance (`?clearance=`, 15 m) lowers the pitch while playing, changing the shot: a warning. */
    minClearance?: number;
    /** Ground farther than this is not counted in the data share (default 20 km, as `visibleBounds`). */
    maxDistance?: number;
    /** A frame with less than this share of its ground on data is a warning (default 0.5). */
    minDataShare?: number;
}
export interface FrameCheck {
    t: number;
    shot: number;
    /** The look-at point. */
    lng: number;
    lat: number;
    zoom: number;
    /** Camera height above the ground under it (metres); null when that ground is unknown. */
    clearance: number | null;
    /** Camera height above sea level. */
    altitude: number;
    /** The look-at point has data, or is sea. */
    lookAtHasData: boolean;
    lookAtSea: boolean;
    /** Share of the frame's land (grid rays within `maxDistance`, sea left out) that has data; 1 when no ray meets land. */
    dataShare: number;
    /** Share of the frame's ground that is sea. */
    seaShare: number;
}
export type Severity = "error" | "warning";
export interface Diagnostic {
    severity: Severity;
    check: "clearance" | "ground-unknown" | "look-at-no-data" | "data-share" | "cut";
    shot: number;
    /** The look-at point of the run's first frame. */
    at: [number, number];
    /** First and last second of the run of frames it concerns, and its worst value. */
    from: number;
    to: number;
    worst: number;
    message: string;
}
export interface ShotSummary {
    shot: number;
    frames: number;
    minClearance: number | null;
    minDataShare: number;
    lookAtNoData: number;
    lookAtSea: number;
    groundUnknown: number;
}
export interface LintResult {
    frames: FrameCheck[];
    shots: ShotSummary[];
    diagnostics: Diagnostic[];
}
/** The checks of one frame. */
export declare function checkFrame(view: View, o: LintOptions): Omit<FrameCheck, "t" | "shot" | "lng" | "lat">;
/** Check every `dt` seconds of a timeline. The look-at height is the timeline's (D18: the player sets it from the ground). */
export declare function lintTimeline(timeline: Timeline, o: LintOptions): LintResult;
