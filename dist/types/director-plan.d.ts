/**
 * E044: Director plan v0 (documents/director.md, Translation step 1). A plan is pure data that people (and later agents) edit: subjects
 * with their footprints, and beats, each with a purpose, a subject, a framing in screen terms, a motion and timing. The compiler turns
 * it into the shot JSON the player reads (shot-player.ts); the plan is never played directly. No DOM, no map: the ground and the sea
 * come from the caller.
 *
 * v0 compiles two motions:
 *
 * - `hold`: the camera stands still for `timing.duration_s`.
 * - `dolly`: the camera moves along its view axis from where the beat before left it to the beat's framing. The speed is planned, not
 *   written: the duration is the shortest that keeps the ground flow (speed over height) under `max_ground_flow` (default 0.5 per second,
 *   director.md's comfort limit) with the player's easeInOut, unless `timing.duration_s` asks for longer.
 *
 * Framing, in screen terms, solved into metres:
 *
 * - `fill`: how much of the frame the subject's footprint takes, the larger of its share of the width and of the height (1: it touches
 *   the frame's edges; above 1: it overflows, the camera is inside it).
 * - `pitch_deg`: degrees from straight down (default 70, framing B, E032).
 * - `from: "sea"`: the camera stands over the sea. Not bearing + 180 (director.md): every bearing is tried, each with its own distance
 *   for the fill, and kept when the ground under the camera is sea; the best is the one whose line of sight to the subject crosses the
 *   most sea, the middle of the run of bearings that tie. `from: { bearing_deg }` fixes the bearing instead.
 *
 * - `follow` (E057): along a line (`lines`) at a height and a pitch, see `PlanMotion`.
 *
 * - `eye` (E059): the camera stated by where it stands, see `PlanMotion`.
 *
 * One subject seen `from` one side keeps one bearing for the whole plan (a later beat does not swing round), and a dolly keeps the
 * bearing and pitch of the beat before it (it moves along the view axis). Diagnostics name the plan's layer they concern.
 */
import { DEFAULT_MAX_BEARING_RATE_DPS, EYE_LIMITS, FOLLOW_MAX_GRADIENT, FOLLOW_VERTICAL_ACCEL } from "./limits.js";
export { DEFAULT_MAX_BEARING_RATE_DPS, EYE_LIMITS, FOLLOW_MAX_GRADIENT, FOLLOW_VERTICAL_ACCEL };
import { type View } from "./camera.js";
import { type EyePose, type LngLat, type Shot } from "./shot-player.js";
export type PlanFrom = "sea" | {
    bearing_deg: number;
};
/**
 * How `fill` is measured: "frame", the larger of the footprint's share of the frame's width and height (E044); "width" (E046), its share
 * of the width only. Seen low and oblique, the height share grows with the footprint's depth toward the camera and hardly changes with
 * the distance (E046: a low orbit of the Oshima yard went from 805 m to 733 m for fill 2.6 to 3.4).
 */
export type FillBy = "frame" | "width";
/**
 * A subject a follow looks at on the way (hfu, 2026-12-06: along a road, a famous building seen sideways): as the camera comes within
 * `far_m` of it the gaze turns toward it, and looks straight at it within `near_m` (default 700 and 300, as the player's points of
 * interest), is held on it while it goes by, then comes back to the line. `near_m` and `far_m` are shared by the follow's landmarks: the
 * first that gives them. The follow's `swing_s` is how long the gaze takes to swing to a landmark and back (default 3 s: at 20 m/s it turns
 * by a few tens of degrees; a shorter swing turns further and faster). The point looked at is the subject's look-at point at `height_share` of its height (0: its
 * foot, 1: its top; default 0.5) when it stands (`structure`), else on the ground.
 */
export interface PlanLandmark {
    subject: string;
    near_m?: number;
    far_m?: number;
    height_share?: number;
}
/**
 * A sight on a timed follow (`stops`): held for `hold_s` seconds, the camera `height_m` above the ground there and still moving. `pass`
 * is the side of the subject it goes round on: `sea` (a cape, seen from off its tip), `land` (a town, with the sea behind it), or `left`
 * or `right` as flown; left out, it stays on the line, and a stop on the line or close beside it is held on the way to it, then let go of.
 * `radius_m`: how far off (default 2.8 times the height). `gaze`: `stop` (default) looks at it; `ahead` only comes down and slows there, the
 * gaze staying along the line (a station on a railway, the town a flight starts from). When the seconds do not
 * hold all the stops, those with the lowest `priority` (default 0) are dropped, among equals the last on the line, and named in a warning.
 */
export interface PlanStop {
    subject: string;
    hold_s: number;
    height_m: number;
    pass?: "sea" | "land" | "left" | "right";
    radius_m?: number;
    priority?: number;
    gaze?: "stop" | "ahead";
}
export interface PlanSubject {
    name: string;
    /** The subject's outline on the ground, [lng, lat] (an open ring: the last point is joined to the first). */
    footprint: Array<[number, number]>;
    /** The point the camera looks at; default the footprint's centroid. */
    look_at?: [number, number];
    /**
     * E053: the subject stands up from its ground (towers, cranes). Its height is measured in the data within `radius_m` of the look-at
     * point, or given as `top_m` (metres above sea level). A travel gazes at its middle: as it arrives there, and on the way when named in
     * `look_on_the_way`; a travel's place may be passed at a share of its height.
     */
    structure?: {
        radius_m: number;
        top_m?: number;
    };
}
/** E046: a named point a travel passes (a strait, a gap between towers); `alt_m`, metres above sea level, is where the gaze goes when it is looked at on the way. */
export interface PlanPlace {
    name: string;
    at: [number, number];
    alt_m?: number;
}
/**
 * E046: one point of a travel's route. `height_m`: the camera's height above sea level there (else the highest ground along the legs
 * either side plus `clearance_m`); `max_ground_flow`: a slower pace there; `round`: once round the place at `radius_m` (`sweep_deg`
 * positive clockwise), entering on the side the route comes from.
 */
export interface PlanVia {
    place: string;
    height_m?: number; /** E053: instead of `height_m`, the camera at `height_share` of the standing subject `of` (0: its foot, 1: its top). */
    of?: string;
    height_share?: number;
    max_ground_flow?: number;
    round?: {
        radius_m: number;
        sweep_deg: number;
    };
}
/**
 * E057: a line on the ground to fly along (a waterfront, a railway, a list of places), [lng, lat] in the order flown.
 * A line may carry its own heights instead: [lng, lat, height] on every point, the height in metres above sea level.
 * A follow over such a line runs on the line's own surface (a bridge deck, a surveyed path) rather than the ground
 * model's: the surface, the envelope and the clearance are all read from the line, and the ground is not asked.
 * All of a line's points carry a height, or none do.
 */
export interface PlanLine {
    name: string;
    path: Array<[number, number] | [number, number, number]>;
}
/**
 * E058: the framing as a follow's gaze reaches the line's point `point` (1 is the first): its height and pitch there, either left out being
 * the beat's. Between two such points they ease from one to the other; the line's ends, when not listed, have the beat's.
 */
export interface PlanFramingAt {
    point: number;
    height_m?: number;
    pitch_deg?: number;
}
export type PlanMotion = {
    type: "hold";
} | {
    type: "dolly";
}
/** E046: round the subject, `sweep_deg` (positive: the camera moves clockwise), at the framing's height; closes in from the joint's radius when it follows a travel. */
 | {
    type: "orbit";
    sweep_deg: number;
}
/** E046: from the beat before's subject to the next beat's, through `via`, looking ahead along the way (and at `look_on_the_way` as they pass). */
 | {
    type: "travel";
    via: PlanVia[];
    look_on_the_way?: string[]; /** E053: this travel's least height over the ground (default `defaults.clearance_m`). */
    clearance_m?: number;
}
/** E046: rise (or sink) above the subject to the framing's `height_m`. */
 | {
    type: "crane";
}
/**
 * E057 (proposed): along `line`, from a cut to a cut, at the framing's `height_m` and `pitch_deg`: the gaze runs the whole line, the
 * camera behind it on the same line. `speed_mps`: a ceiling on the speed (else the ground-flow limit alone). `smooth_m`: the width
 * in metres of the smoothing the compiler lays on the line (and on the framing's leads and heights along it); a mapped centre line
 * has a kink at every vertex, and a wider smoothing cuts its corners further and turns the camera more gently (default
 * `FOLLOW_SMOOTH_M`, 200: what every follow has had).
 * With `stops` it is a timed follow: it takes the beat's `timing.duration_s`, low and slow at the stops and high and fast between them
 * (timed-follow.ts); `framing.height_m` is its height between them, raised when the time asks for it. It becomes a `poses` shot.
 */
 | {
    type: "follow";
    line: string;
    speed_mps?: number;
    framing_at?: PlanFramingAt[];
    landmarks?: PlanLandmark[];
    swing_s?: number;
    smooth_m?: number;
    stops?: PlanStop[];
}
/**
 * E059 (proposed): the camera standing at `at`, looking toward `bearing_deg` at the framing's `pitch_deg`, `height_m` above the ground
 * there (the framing's) or at `alt_m` above sea level (a roof, which the ground does not hold). After another `eye` beat the camera
 * flies there from it (`speed_mps`, default 10; `rise_m` lifts the way, see `EyeShot`), its seconds planned; else it cuts there and
 * stands for `timing.duration_s`, as it does when the place and view are those it has.
 */
 | {
    type: "eye";
    at: [number, number];
    bearing_deg: number;
    alt_m?: number;
    speed_mps?: number;
    rise_m?: number;
};
export interface PlanBeat {
    /** Why the beat is there, in words (copied to the shot's `intent`). */
    purpose: string;
    /** A line of text the host shows while the beat plays (copied to the `caption` of each of the beat's shots): the place being shown. */
    caption?: string;
    /** The subject (a travel's is the route's name: it goes from the beat before's subject to the next beat's). */
    subject: string;
    /**
     * `height_m` (E046): the camera's height above the subject's ground (orbit, crane); a follow's (E057): above the highest ground from
     * under the camera to where it looks. A travel has no framing.
     */
    framing?: {
        fill?: number;
        fill_by?: FillBy;
        pitch_deg?: number;
        from?: PlanFrom;
        height_m?: number;
    };
    motion: PlanMotion;
    /** E053: `pace` scales the beat's planned speed (1: as planned; 0.7: slower): an orbit's turn rate, a travel's, dolly's and crane's ground flow; a hold lasts 1/pace as long. */
    timing?: {
        duration_s?: number;
        pace?: number; /** E067: the joint with the beat before is smooth over this many seconds (the shot's `join_s`). */
        join_s?: number;
    };
}
export interface DirectorPlan {
    title: string;
    intent?: string;
    subjects: Record<string, PlanSubject>;
    places?: Record<string, PlanPlace>;
    lines?: Record<string, PlanLine>;
    /**
     * `clearance_m` (E046): a travel's least height over the ground (default 100); `max_bearing_rate_dps` (E046): an orbit's turn rate
     * (default 3 degrees per second, a slow look; director.md's comfort limit is 15).
     */
    defaults?: {
        pitch_deg?: number;
        from?: PlanFrom;
        max_ground_flow?: number;
        clearance_m?: number;
        max_bearing_rate_dps?: number;
    };
    beats: PlanBeat[];
}
export interface CompileContext {
    width: number;
    height: number;
    /** Vertical field of view the plan is framed for, degrees (default: MapLibre's, 36.87). */
    fov_deg?: number | undefined;
    /** Ground height (metres above sea level) at a point, where known. */
    ground: (lng: number, lat: number) => number | null;
    isSea: (lng: number, lat: number) => boolean;
    /** E053: the top of the data (metres above sea level) within `radius_m` of a point, where the tiles are at hand. */
    top?: (lng: number, lat: number, radius_m: number) => number | null;
}
export type PlanLayer = "plan" | "subject" | "framing" | "motion" | "timing";
export interface PlanDiagnostic {
    severity: "error" | "warning";
    layer: PlanLayer;
    beat: number | null;
    message: string;
}
/** What a beat compiled to, in real values (director.md: show what changed in real values after each recompile). */
export interface BeatReport {
    beat: number;
    motion: PlanMotion["type"];
    look_at: [number, number];
    bearing: number;
    pitch: number;
    /** Camera to look-at point, metres, at the beat's end. */
    range_m: number;
    /** Camera height above the look-at point, metres, at the beat's end. */
    height_m: number;
    /** The ground point under the camera at the beat's end. */
    camera_at: [number, number];
    camera_over_sea: boolean;
    /** Share of the line of sight's ground, camera to subject, that is sea. */
    sea_share: number;
    fill: number | null;
    /** Seconds; for an orbit and a travel the planned flight's (E031), filled in by the caller from the parsed shot (null until then). */
    duration_s: number | null;
    /** E046: the path's length (orbit, travel, follow), metres. */
    length_m?: number;
    /** E046: a travel's (E057: a follow's) lowest planned camera height over the ground at its points, metres. */
    min_clearance_m?: number;
    /** E058: a follow's framing at the points of its line that give one (and at its ends): where the gaze is, how high, how steep, how far ahead. */
    framed?: Array<{
        point: number;
        height_m: number;
        pitch_deg: number;
        lead_m: number;
    }>;
    /** E053: the standing subjects a travel gazes at or passes by, with the heights used (metres above sea level). */
    structures?: Array<{
        name: string;
        foot_m: number;
        top_m: number;
    }>;
    /** A follow with `stops`: the seconds of the beat each stop kept is held, and the greatest height above the ground, metres. */
    stops?: Array<{
        name: string;
        from_s: number;
        to_s: number;
    }>;
    top_m?: number;
    /** E046: the sweep an orbit flies (the plan's, adjusted to end facing the way out when a travel follows). */
    sweep_deg?: number;
}
export interface CompileResult {
    shots: Shot[];
    reports: BeatReport[];
    diagnostics: PlanDiagnostic[];
}
export declare const DEFAULT_PITCH_DEG = 70;
export declare const DEFAULT_MAX_GROUND_FLOW = 0.5;
/** Bearings tried for `from: "sea"`, degrees apart. */
export declare const SEA_BEARING_STEP_DEG = 5;
/** The area centroid of a ring. */
export declare function centroid(ring: ReadonlyArray<[number, number]>): [number, number];
/** How much of the frame the footprint takes (the larger share of width and height) for a view; Infinity when a point is behind the camera. */
export declare function fillOf(view: View, ring: ReadonlyArray<[number, number]>, by?: FillBy): number;
/** The distance (metres, camera to look-at point) that gives the footprint `fill` of the frame. */
export declare function distanceForFill(look: LngLat, centreZ: number, bearing: number, pitch: number, ring: ReadonlyArray<[number, number]>, fill: number, width: number, height: number, by?: FillBy, fovDeg?: number): number;
/**
 * The shortest dolly duration (seconds, to 0.1 s) between two distances at a pitch that keeps the ground flow (the camera's speed over its
 * height above the look-at point, director.md's comfort limit) under `maxGroundFlow` per second. Along the view axis the speed over the
 * distance is d'/d, which with log interpolation and easeInOut peaks at 3 |ln(d1/d0)| / T; the height is d cos(pitch).
 */
export declare function dollyDuration(d0: number, d1: number, maxGroundFlow: number, pitchDeg: number): number;
/** E046: the horizontal stand-off that gives `fill` at a fixed camera height `h` (fill shrinks as the camera backs off). */
export declare function radiusForFillAtHeight(look: LngLat, centreZ: number, bearing: number, h: number, ring: ReadonlyArray<[number, number]>, fill: number, ctx: CompileContext, by?: FillBy): number;
export declare const DEFAULT_CLEARANCE_M = 100;
/** E053: a travel's gaze turns to a standing subject from `STRUCTURE_FAR` times its height away and rests on it within `STRUCTURE_NEAR` times. */
export declare const STRUCTURE_FAR = 12;
export declare const STRUCTURE_NEAR = 6;
/**
 * E059: the shortest seconds (to 0.1) for an eye to go from `a` to `b` with the player's easeInOut (its rate peaks at 3 times the mean,
 * its acceleration at 12 per second squared of the whole way) within the limits at `pace`; 0 when it does not move or turn.
 */
export declare function eyeDuration(a: EyePose, b: EyePose, rise: number, speed: number, pace: number): number;
/** E057: a follow's path points, metres apart. */
export declare const FOLLOW_STEP_M = 5;
/** E057: the half width of a follow's height envelope, metres; also the default width of the box means that smooth its line and heights (a follow's `smooth_m` overrides that width). */
export declare const FOLLOW_SMOOTH_M = 200;
/** E058: how far a follow's camera may move per metre the gaze moves while its framing changes (1: the lead holds). */
export declare const FOLLOW_CAMERA_ADVANCE: readonly [number, number];
export declare function compilePlan(plan: DirectorPlan, ctx: CompileContext): CompileResult;
/** The compiled shots as a shot script (the JSON the player and the linter read). */
export declare function shotScriptOf(plan: DirectorPlan, result: CompileResult, source: string): Record<string, unknown>;
/** The zoom MapLibre shows a compiled hold at (for the linter's --start). */
export declare function zoomOfRange(range: number, heightPx: number, lat: number): number;
