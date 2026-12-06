/**
 * The tour's track in the map, as the rails of a roller coaster (hfu, 2026-12-06: the path to be traveled, and the one traveled, not
 * only a trace left behind): two rails and their ties under the camera's own path, bright ahead and dim behind. A MapLibre custom
 * layer (Web Mercator only; MapLibre and its types are not needed at run time), drawn over everything so that it can always be seen.
 */
import type { CustomLayerInterface, CustomRenderMethodInput } from "maplibre-gl";
import { type TrackPoint } from "./index.js";
export interface RailOptions {
    /** How far below the camera the rails run, as a share of its height above the look-at point (default 0.5). */
    drop?: number;
}
export interface Rails {
    /** Mercator x, y, z relative to `origin`, and the tour second: four numbers a vertex, triangles. */
    vertices: Float32Array;
    origin: [number, number];
}
/** The rails' geometry. The gauge grows with the camera's height; a jump (a cut) leaves a gap; a camera at rest lays no rail. */
export declare function railsOf(track: readonly TrackPoint[], options?: RailOptions): Rails;
export declare class TrackLayer implements CustomLayerInterface {
    readonly id: string;
    readonly type = "custom";
    readonly renderingMode = "3d";
    private rails;
    private now;
    private dirty;
    private gl;
    private program;
    private buffer;
    private array;
    private repaint;
    constructor(id?: string);
    setTrack(track: readonly TrackPoint[], options?: RailOptions): void;
    /** The tour second the camera is at: what comes before it is drawn as traveled. */
    setTime(t: number): void;
    onAdd(map: {
        triggerRepaint(): void;
    }, context: WebGLRenderingContext | WebGL2RenderingContext): void;
    onRemove(): void;
    render(context: WebGLRenderingContext | WebGL2RenderingContext, input: CustomRenderMethodInput): void;
}
