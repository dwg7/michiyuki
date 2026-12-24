/**
 * The camera of a map view, as MapLibre builds it, in a metric frame (east, north, up in metres) whose origin is the
 * view centre on the ground at height 0 and whose scale is Mercator at the view's latitude. Shared by the software
 * renderer (cpu-render.ts) and the choice of tiles by distance (mixed-selection.ts). No DOM or WebGL here.
 */
/** Spherical Web Mercator circumference (EPSG:3857), metres (as src/tile-geometry.ts; the camera core imports nothing outside camera/). */
export declare const EARTH_CIRCUMFERENCE_METRES: number;
export interface View {
    lng: number;
    lat: number;
    /** MapLibre zoom (512-pixel tiles). */
    zoom: number;
    /** Degrees clockwise from north. */
    bearing: number;
    /** Degrees from straight down. */
    pitch: number;
    width: number;
    height: number;
    /** Height in metres of the point the camera looks at. */
    centreZ: number;
    /** Vertical field of view, degrees (default: MapLibre's, 36.87). */
    fov_deg?: number | undefined;
    /**
     * E034: the ground height (metres) at a point, where it is known (the terrain); the tile selection then measures each tile at its own
     * ground instead of at `centreZ` (a ridge above the view's centre is nearer the camera). Undefined, or a point it returns no height
     * for: `centreZ`.
     */
    groundAt?: (lng: number, lat: number) => number | null | undefined;
    /** E042: how high above `groundAt` the data reaches, for the near-ground march of `visibleBounds` (default `CANOPY_M`). */
    canopy?: number;
}
/** MapLibre's default vertical field of view, radians. */
export declare const FOV = 0.6435011087932844;
/** The vertical fields of view taken (degrees): what MapLibre itself draws. */
export declare const FOV_RANGE_DEG: readonly [number, number];
export type V3 = [number, number, number];
export declare const dot: (a: V3, b: V3) => number;
export declare const mercator: (lng: number, lat: number) => [number, number];
export interface CameraModel {
    /** Metres per Mercator unit at the view's latitude. */
    K: number;
    /** Mercator coordinates of the view centre. */
    mx: number;
    my: number;
    /** Forward, right and up unit vectors (east, north, up). */
    f: V3;
    right: V3;
    up: V3;
    /** Camera position in the metric frame. */
    position: V3;
    /** Pixels per unit of x / depth. */
    pxPerUnit: number;
}
/**
 * Metres from the camera to the point it looks at (the map centre) for a MapLibre zoom, a canvas `heightPx` CSS pixels
 * tall, at latitude `lat`: the centre is drawn at 512 * 2^zoom pixels per Mercator unit, and the camera sits where the
 * vertical field of view spans the canvas height. The same relation cameraModel uses; `zoomForDistance` inverts it.
 */
export declare function distanceForZoom(zoom: number, heightPx: number, lat: number, fovDeg?: number): number;
/** The MapLibre zoom that puts the camera `distance` metres from the point it looks at (the inverse of `distanceForZoom`). */
export declare function zoomForDistance(distance: number, heightPx: number, lat: number, fovDeg?: number): number;
export declare function cameraModel(view: View): CameraModel;
/**
 * The map zoom at which a point (in the metric frame) would be drawn at the same scale as it is now: the view centre
 * gives the view's zoom, a point twice as far along the view direction gives one zoom less. Points at or behind the
 * camera give Infinity.
 */
export declare function effectiveZoom(camera: CameraModel, point: V3): number;
/**
 * The ground the view can see, as [west, south, east, north] in degrees: the screen's corners and the middle of its
 * top and bottom edges, cast onto the horizontal plane at the view's ground height. A ray that rises or meets the plane
 * beyond `maxDistance` metres is cut at that distance (a tilted view shows to the horizon, which has no bound).
 * When the view knows the ground (`groundAt`), each ray of the bottom edge also adds the first point where it comes down to the ground plus
 * `CANOPY_M` (E039): over high ground the bottom of the screen shows land much nearer the camera than the plane at the
 * centre's height says, and the tiles there were left out (the near hills vanished from some frames of the shipyards video).
 */
export declare function visibleBounds(view: View, maxDistance?: number): [number, number, number, number];
/**
 * How high above the ground the things on it reach (trees, houses, cranes), for the nearest ground a ray can show. E039 set 80 m by
 * looking (40 m had left a hill out of two frames). E042 measured the highest splat of 2 m cells above the terrain the view sees
 * (Nagasaki 6,000 cells, Kawazu 1,800; terrain of map zooms 12 to 17): 99.9th percentile 33 to 42 m, the highest 83 m (Nagasaki). A
 * percentile would cut the tallest things at the screen's bottom edge, which is where E039's hole was; the margin is the highest
 * measured, rounded up.
 */
export declare const CANOPY_M = 85;
/** E039: the horizontal step (metres) at which `visibleBounds` follows a ray down to the ground. */
export declare const GROUND_STEP_M = 25;
