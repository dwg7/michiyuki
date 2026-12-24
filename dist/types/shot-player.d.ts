import { type TrackMotion } from "./track-motion.js";
import { type JointBlend } from "./joint-blend.js";
export interface LngLat {
    lng: number;
    lat: number;
}
/** A camera as the player moves it: the look-at point and the camera's place relative to it. */
export interface CameraState {
    lng: number;
    lat: number;
    /** Metres from the camera to the look-at point. */
    distance: number;
    /** Degrees from straight down. */
    pitch: number;
    /** Degrees clockwise from north. */
    bearing: number;
    /** Height of the look-at point above sea level, metres, when the player sets it (terrain on); absent: the map's own. */
    elevation?: number;
}
export type Easing = "linear" | "easeIn" | "easeOut" | "easeInOut";
/** The easing on shot progress u in [0, 1] (clamped). */
export declare function ease(easing: Easing, u: number): number;
/** How a shot states where the camera stands; any subset (see the file comment for the meaning of each). */
export interface CameraSpec {
    zoom?: number;
    pitch?: number;
    bearing?: number;
    alt_m?: number;
    radius_m?: number;
    range_m?: number;
}
/**
 * `join_s`: the joint with the shot before is made smooth over this many seconds, centred on the joint (limited to half of each shot): the
 * camera leaves the shot before early and joins this one late along a curve that keeps their positions and speeds, instead of stopping at one
 * and starting from the other (see `blendJoints`). Not for the first shot.
 */
interface ShotBase {
    duration_s: number;
    easing: Easing;
    join_s?: number; /** A line of text for the host to show while the shot plays (the player passes the shot to `onShot`; it draws nothing). */
    caption?: string;
}
export interface HoldShot extends ShotBase {
    type: "hold";
    look_at: LngLat;
    camera: CameraSpec;
}
export interface CraneShot extends ShotBase {
    type: "crane";
    look_at: LngLat;
    from: {
        alt_m?: number;
    };
    to: {
        alt_m: number;
    };
}
export interface TraverseShot extends ShotBase {
    type: "traverse";
    from_look_at?: LngLat;
    to_look_at: LngLat;
    camera: CameraSpec;
}
export interface OrbitShot extends ShotBase {
    type: "orbit";
    look_at: LngLat;
    camera: CameraSpec;
    sweep_deg: number;
}
export interface DollyShot extends ShotBase {
    type: "dolly";
    look_at: LngLat;
    to: {
        range_m: number;
    };
}
/** A path point: longitude, latitude, and optionally the height in metres above sea level. */
export type PathPoint = [number, number] | [number, number, number];
export interface TrackShot extends ShotBase {
    type: "track";
    path: PathPoint[];
    offset_m: number;
    alt_m: number;
    lead_m: number;
    /** E046: the lead at the end of the track (default `lead_m`): the look-ahead changes linearly along it, so a track can join two orbits of different radii. */
    lead_end_m?: number;
    /**
     * E031 (proposed): `motion` rounds the path's corners and plans the speed along it (track-motion.ts); the shot's duration then comes
     * from the plan and `timing` maps seconds to the arc length the camera's base point has travelled.
     */
    motion?: TrackMotion;
    timing?: {
        t: number[];
        s: number[];
        v?: number[];
    };
    /**
     * E057 (proposed): the look-at point takes the height of the camera's base, not of the path under itself, so the camera looks down by
     * the same angle while it climbs and sinks along a path whose heights follow the ground.
     */
    level_gaze?: boolean;
    /**
     * E058 (proposed): framing that changes along the track, one value per path point, taken where the camera's base is: `leads_m`, how far
     * ahead the look-at point runs (in place of `lead_m` and `lead_end_m`; it may not shrink as fast as the path runs, the gaze only goes
     * forward), and `drops_m`, the camera's height above the look-at point, whose height the path under it then does not give.
     */
    leads_m?: number[];
    drops_m?: number[];
    /** E031 (proposed): a point of interest the camera keeps looking at while it flies along the path (else the path `lead_m` ahead). */
    look_at?: LngLat & {
        alt?: number;
    };
    /**
     * E032 (proposed): with `look_at`, the steepest view allowed (degrees from straight down; default `TRACK_LOOK_MAX_PITCH_DEG`). The
     * camera turns toward the point; a point nearer than this pitch allows is the map's centre, a farther one is kept in the upper part of
     * the frame (`frame_place`, default `TRACK_LOOK_FRAME_PLACE`) with the pitch at the limit, the camera rising above `alt_m` when that needs it. A far point
     * then does not lay the view flat (a flat view wants tiles to the horizon, E031 C).
     */
    max_pitch_deg?: number;
    /** E032 (proposed): where a far point of interest is kept, as a fraction of the upper half of the frame (0: centre, 1: top edge). */
    frame_place?: number;
    /**
     * E037 (proposed): points of interest passed on the way. Without `look_at`, the camera turns from the path ahead toward the nearest
     * one as it comes within `pois_far_m` (default 700) and looks straight at it within `pois_near_m` (default 300), smoothly in between,
     * then turns back to the path as it leaves; one track can so visit several places without a cut. `[lng, lat, alt]`: the gaze goes to
     * that height above sea level (a tower's middle, say) instead of the ground.
     */
    pois?: Array<LngLat & {
        alt?: number;
        near_m?: number;
        far_m?: number;
    }>;
    /**
     * E053: `[lng, lat, alt, near_m, far_m]` gives a point its own reach instead of `pois_near_m` and `pois_far_m` (a tower is looked at
     * from farther than a house front). Turned to points of interest, the gaze is never flatter than `POI_MAX_PITCH_DEG` (a point at the
     * camera's height): the look-at height is lowered along it, the camera where it was. Such a point is let go sooner behind (`OWN_REACH_RELEASE`).
     */
    pois_near_m?: number;
    pois_far_m?: number;
    /** How long the gaze takes to swing to a point and back, seconds (default `POI_SMOOTH_S`, 3: a gaze swings through a few tens of degrees at 20 m/s; shorter swings further and faster). */
    pois_smooth_s?: number;
}
/** E059: a camera stated by where it stands: its place, its height above sea level, and the way it looks (`pitch` from straight down). */
export interface EyePose {
    lng: number;
    lat: number;
    alt: number;
    bearing: number;
    pitch: number;
}
/**
 * E059 (proposed): the camera moved by its own place instead of a look-at point (a roof's edge, a square seen from a window): from `from`
 * (default: where the camera is) to `to`, the place and height in a straight line with the shot's easing, the bearing the short way round;
 * `rise_m` lifts the way by a parabola, highest in the middle (over a parapet between the two).
 */
export interface EyeShot extends ShotBase {
    type: "eye";
    from?: EyePose;
    to: EyePose;
    rise_m?: number;
}
/** One pose of a `poses` shot: `[lng, lat, alt, bearing, pitch]`, as the fields of `EyePose`. */
export type PoseRow = [number, number, number, number, number];
/**
 * A camera path computed elsewhere: `eyes[k]` is where the camera stands `k * step_s` seconds into the shot, and the shot lasts
 * `(eyes.length - 1) * step_s`. At those times the camera is that eye; between them it follows a Catmull-Rom curve through the
 * poses, held within `POSES_CURVE_M` of the straight line from one to the next. The times are the path's own, so there is no easing.
 */
export interface PosesShot extends ShotBase {
    type: "poses";
    step_s: number;
    eyes: PoseRow[];
}
/** How far (metres of the camera's place) a `poses` shot's curve may leave the straight line between two poses. */
export declare const POSES_CURVE_M = 1;
export type Shot = HoldShot | CraneShot | TraverseShot | OrbitShot | DollyShot | TrackShot | EyeShot | PosesShot;
/** E059: how far along its view the look-at point of an eye camera is put: where it meets the ground's level under the eye, within these. */
export declare const EYE_LOOK_M: readonly [number, number];
/** E059: where a camera stands. */
export declare function eyeOf(c: CameraState): EyePose;
/**
 * E059: the camera standing at `eye`, as the player moves cameras: a look-at point on its view, where the view meets the level of the
 * ground under the eye (`ground`, metres above sea level), no nearer than `EYE_LOOK_M[0]`: a nearer one would ask the map for a zoom
 * past what it draws, and the view is the same wherever on it the point is put (it may lie under the ground).
 */
export declare function cameraAtEye(eye: EyePose, ground?: number): CameraState;
export interface ShotScript {
    shots: Shot[];
    warnings: string[];
}
/**
 * Reads a shot script (parsed JSON). A packed script (`packed: "delta1"`, shot-packing.ts) is unpacked first, so what is
 * read is the same either way. Throws on anything it cannot play (an unknown type, a missing look-at point, a `track`
 * path of fewer than two points or of no length, heights on some path points only, a duration that is not a positive number, a value that is not a number); keys it does not
 * use (`intent`, `subject`, `_note`, ...) are ignored. `warnings` lists what it plays differently from what the script says.
 */
export declare function parseShotScript(json: unknown): ShotScript;
/** Where the camera stands for a spec, around `look`, keeping from `base` what the spec does not give. */
export declare function resolveCamera(spec: CameraSpec, base: CameraState, look: LngLat, heightPx: number): CameraState;
/** Half the length over which a track's direction is smoothed (metres either way), for the side the camera stands on. */
export declare const TRACK_TANGENT_HALF_WIDTH_M = 25;
/** E039: the standard deviation (seconds) of the time smoothing of what points of interest do to a planned track's gaze. */
export declare const POI_SMOOTH_S = 3;
/** E039: the step (seconds) at which that offset is computed in advance. */
export declare const POI_SMOOTH_DT_S = 0.25;
/** E053: the flattest gaze at points of interest, degrees from straight down (the map shows at most 85). */
export declare const POI_MAX_PITCH_DEG = 83;
/**
 * E053: a point with its own reach is let go sooner as it goes aside (full until 60 degrees off ahead, gone at 101, against 100 and 155):
 * seen from far, it stays in reach long after the pass, and the gaze went back to it over land without data.
 */
export declare const OWN_REACH_RELEASE = 0.2;
/** The smallest height of a track's camera above its look-at point (metres), so it never looks up or sideways along a slope. */
export declare const TRACK_MIN_HEIGHT_M = 1;
/** E032: a track's steepest view toward a point of interest when the script gives none (hfu chose 70 with 0.9 by eye, 2026-11-28). */
export declare const TRACK_LOOK_MAX_PITCH_DEG = 70;
/** E032: where a far point of interest is kept, as a fraction of the upper half of the frame (0: the centre, 1: the top edge). */
export declare const TRACK_LOOK_FRAME_PLACE = 0.9;
/** How much farther than the straight interpolation a traverse pulls back at its middle (0.5: half as far again). */
export declare const TRAVERSE_PULL_BACK = 0.5;
export interface TimelineSegment {
    shot: Shot;
    /** Seconds from the start of the script. */
    start: number;
    duration: number;
    /** The camera at shot progress u in [0, 1], before easing (the segment applies the shot's easing). */
    at: (u: number) => CameraState;
}
export interface Timeline {
    segments: TimelineSegment[];
    duration: number;
    start: CameraState;
    end: CameraState;
    /** The smooth joints (`join_s`): over each window the camera is a curve between the shots, not either of them. */
    joints?: JointBlend[];
}
/** Ground height at a point (metres above sea level), when known. */
export type GroundAt = (lng: number, lat: number) => number | null | undefined;
/**
 * The shots as one timeline, starting from `start` (the map's camera when playing begins), for a canvas `heightPx` tall.
 * With `groundAt`, every frame carries the look-at point's height: the ground at the shot's first and last look-at point,
 * interpolated with the shot's easing (a shot whose look-at point stays has one height), so the camera does not ride the
 * terrain between them. Where the ground is not known, the height carries over from the frame before.
 */
export declare function buildTimeline(shots: readonly Shot[], start: CameraState, heightPx: number, groundAt?: GroundAt): Timeline;
/** The camera at `time` seconds into the timeline (before the start: the first shot's start; after the end: the last frame). */
export declare function sampleTimeline(timeline: Timeline, time: number): {
    camera: CameraState;
    index: number;
};
/** The MapLibre view for a camera on a canvas `heightPx` tall; pitch is kept within [0, maxPitch]. */
export declare function mapViewOf(camera: CameraState, heightPx: number, maxPitch?: number, fovDeg?: number): MapView;
/** The options `jumpTo` gets; `elevation` (the look-at point's height) only when the player sets it. */
export interface MapView {
    center: [number, number];
    zoom: number;
    pitch: number;
    bearing: number;
    elevation?: number;
}
/** The camera of a MapLibre view (the inverse of `mapViewOf`, for the starting point). */
export declare function cameraOfMapView(view: {
    lng: number;
    lat: number;
    zoom: number;
    pitch: number;
    bearing: number;
    elevation?: number;
}, heightPx: number, fovDeg?: number): CameraState;
/** What the driver needs of a MapLibre map. */
export interface PlayerMap {
    jumpTo(options: MapView): unknown;
    getCenter(): {
        lng: number;
        lat: number;
    };
    getZoom(): number;
    getPitch(): number;
    getBearing(): number;
    getMaxPitch(): number;
    /** The map's largest zoom (MapLibre: 22 unless the map is made with `maxZoom`); the player warns when the tour needs more. */
    getMaxZoom?(): number;
    getCanvas(): {
        clientHeight: number;
    };
    /** The map's vertical field of view, degrees; needed only to play with `fov_deg`. */
    getVerticalFieldOfView?(): number;
    setVerticalFieldOfView?(fov: number): unknown;
    /** With terrain (MapLibre): the look-at point's height, the ground at a point, and the switch that keeps the look-at point on the ground. */
    getCenterElevation?(): number;
    queryTerrainElevation?(lngLat: {
        lng: number;
        lat: number;
    }): number | null | undefined;
    getTerrain?(): unknown;
    getCenterClampedToGround?(): boolean;
    setCenterClampedToGround?(clamped: boolean): void;
    getContainer(): {
        addEventListener(type: string, listener: (event: {
            target: unknown;
        }) => void, options?: {
            capture?: boolean;
        }): void;
        removeEventListener(type: string, listener: (event: {
            target: unknown;
        }) => void, options?: {
            capture?: boolean;
        }): void;
    };
}
export interface PlayOptions {
    /** Called when a shot starts (index into the script's shots). */
    onShot?: (index: number, shot: Shot) => void;
    /** Called once when playing ends: "done", "user" (manual input) or "stopped" (the returned stop()). */
    onEnd?: (reason: "done" | "user" | "stopped") => void;
    /** Called for what would make the tour look other than planned (a map `maxZoom` too small); default: `console.warn`. */
    onWarning?: (message: string) => void;
    /** Called every frame with the seconds played and the script's length. */
    onFrame?: (time: number, duration: number) => void;
    /**
     * Where the camera will be: called about every `aheadEvery` ms (default 500) with the map views `ahead` seconds from now
     * (default 1.5 and 3, within the script), so tiles can be loaded before the camera gets there.
     */
    onAhead?: (views: MapView[]) => void;
    ahead?: readonly number[];
    aheadEvery?: number;
    /** Input that does not take the camera back (the player's own control sits inside the map's container). */
    ignoreInput?: (event: {
        target: unknown;
    }) => boolean;
    /**
     * The ground height at a point, when the caller knows it (for example from the data's own heights): the player then sets the
     * look-at point's height with or without terrain, as it does with terrain. With terrain it replaces the terrain's own query.
     */
    groundAt?: GroundAt;
    /**
     * The vertical field of view to play with, degrees (default: MapLibre's own, 36.87, and the map is not touched). The player sets it on
     * the map with the first frame and leaves it there, so the view stays as the tour left it. The camera stands where it would without
     * it, only the frame is wider or narrower: a script's `zoom` and a track's `frame_place` are read at the default field of view.
     */
    fov_deg?: number | undefined;
    /** The frame clock (default: the browser's requestAnimationFrame); tests pass their own. */
    frames?: FrameClock;
    /**
     * Playback rate at the start (default 1): tour seconds per wall-clock second. Negative plays backward (rewind), 0 pauses. It multiplies
     * any track's own `time_scale`. Change it while playing with the handle's `setRate`. A negative rate at the start plays from the end.
     */
    rate?: number;
}
/**
 * What `playShots` returns: calling it stops the tour (as before); `setRate` changes the playback rate (negative: backward, 0: pause),
 * `seek` jumps to a tour time in seconds (clamped to the tour), `time` and `rate` read the current ones, `duration` is the tour's length.
 */
export interface TourHandle {
    (): void;
    setRate(rate: number): void;
    seek(time: number): void;
    time(): number;
    rate(): number;
    readonly duration: number;
}
export interface FrameClock {
    request(callback: (now: number) => void): number;
    cancel(id: number): void;
}
/**
 * The most wall-clock seconds one frame moves a playing tour on (before the playback rate). A hidden page gets no frames; without
 * this the first frame after it came back would jump the tour ahead by all the time away. At 4 frames a second or more the tour
 * plays in real time; slower than that it plays slow.
 */
export declare const MAX_FRAME_S = 0.25;
/**
 * Plays the script on the map from the current view, one `jumpTo` per animation frame. Any pointer, wheel, touch or key
 * input on the map stops it at once and leaves the camera where it is. Returns a function that stops it, which also carries
 * the playback rate and seeking (`TourHandle`). The tour's time is a media clock: each frame adds the wall-clock seconds since the
 * last frame (`MAX_FRAME_S` at most) times the rate, so the camera at any time is the same however it was reached (the timeline is a pure function of time).
 * Playing forward ends at the tour's end ("done"); playing backward stops at its start and waits there.
 */
/**
 * The script's timeline from the map's present view, as the player builds it: with terrain, or with `groundAt`, the player sets the
 * look-at point's height itself (see the file comment) and switches the map's clamping off; `restore` switches it back.
 */
export declare function timelineOnMap(map: PlayerMap, script: ShotScript, groundAtOption?: GroundAt, fovDeg?: number): {
    timeline: Timeline;
    restore: () => void;
};
/**
 * A map cannot be zoomed past its `maxZoom`: it does so silently, and the camera then stands farther from what it looks at than
 * planned (a street-level track needs about zoom 23). The warning to give for a timeline on such a map, sampled every `dt` seconds.
 */
export declare function zoomWarning(timeline: Timeline, heightPx: number, maxZoom: number | undefined, dt?: number, fovDeg?: number): string | undefined;
export declare function playShots(map: PlayerMap, script: ShotScript, options?: PlayOptions): TourHandle;
/** The rates the demo offers (shot-control.ts): backward, slower, and faster. */
export declare const PLAYBACK_RATES: readonly number[];
/** What the playback is doing, for the demo's status control (shot-control.ts). */
export type PlaybackState = {
    kind: "loading";
}
/**
 * A state of the host's own, before or between plays (Dorayaki: waiting for the tour's tiles, E029): its status line, and what the
 * control shows with it. `busy`: work in progress, the camera is not moving yet (an amber lamp, moving stripes while `progress` is
 * not given). `title` explains it on hover.
 */
 | {
    kind: "host";
    text: string;
    button?: "Stop";
    progress?: number;
    lamp?: "amber" | "green";
    busy?: boolean;
    title?: string;
} | {
    kind: "ready";
    count: number;
    duration: number;
} | {
    kind: "error";
    message: string;
} | {
    kind: "playing";
    index: number;
    count: number;
    type: Shot["type"];
    time: number;
    duration: number;
    rate?: number;
} | {
    kind: "done";
    duration: number;
} | {
    kind: "user" | "stopped";
    time: number;
    duration: number;
};
/** The length of a script in seconds (the sum of its shots). */
export declare const scriptDuration: (script: ShotScript) => number;
/** The status line, the button's label (none while loading or after an error), the progress in [0, 1], and a lamp: green while playing. */
export declare function describePlayback(state: PlaybackState): {
    text: string;
    button?: "Play tour" | "Stop" | "Replay";
    progress: number;
    lamp?: "amber" | "green";
};
export {};
