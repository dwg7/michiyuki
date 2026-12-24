/**
 * The facade (documents/camera-api.md, step 1): a director plan or a shot script, and what the caller knows about the world, become a
 * tour: a camera as a function of time, with checks before it plays. Nothing about the world is required to be known; a check that
 * cannot be made is listed in `notChecked`, never counted as passed. No DOM, no map (play it with `playShots(map, tour.script)`).
 */
import { type BeatReport, type DirectorPlan, type PlanDiagnostic } from "./director-plan.js";
import { type Limits } from "./limits.js";
import { type FlightStats } from "./flight-log.js";
import { type Revision, type RevisionResult } from "./plan-revise.js";
import { type CameraState, type ShotScript, type Timeline } from "./shot-player.js";
import { type Diagnostic, type LintResult } from "./tour-lint.js";
/** What the caller knows about the world; every part is optional. */
export interface World {
    /** Metres above sea level; null where unknown. Without it the look-at heights are not set and clearance is not checked. */
    ground?: (lng: number, lat: number) => number | null;
    /** Without it every point is land: a plan asking for a view from the sea does not compile. */
    isSea?: (lng: number, lat: number) => boolean;
    /** The top of what stands within `radiusM` of a point (a plan's standing subjects). */
    top?: (lng: number, lat: number, radiusM: number) => number | null;
    /** Whether there is data to show at a point. Without it the data edge is not checked. */
    hasData?: (lng: number, lat: number) => boolean;
}
/** The frame, in CSS pixels; `fov_deg` is its vertical field of view (default: MapLibre's, 36.87): play with the same one. */
export interface Viewport {
    width: number;
    height: number;
    fov_deg?: number | undefined;
}
export { DEFAULT_LIMITS, type Limits } from "./limits.js";
export interface Tour {
    script: ShotScript;
    timeline: Timeline;
    /** Seconds. */
    duration: number;
    /** The camera at second `t` (a function of time only: seeking is sampling), and the shot it is in. */
    sample(t: number): {
        camera: CameraState;
        index: number;
    };
    /** From a plan: what each beat became, in metres and seconds. Empty for a shot script. */
    reports: BeatReport[];
    /** From a plan: the compiler's warnings (errors throw `TourError`). */
    diagnostics: PlanDiagnostic[];
    check(limits?: Limits): CheckResult;
}
export interface CheckResult {
    flight: FlightStats;
    /** Shots turning faster than the limit. */
    turning: Array<{
        shot: number;
        bearingRateDps: number;
    }>;
    /** Shots over a speed, acceleration or jerk limit; only the limits given are judged (none by default). */
    over: Array<{
        shot: number;
        measure: "speed" | "accel" | "jerk";
        value: number;
        limit: number;
    }>;
    /** Clearance and data edge, when the ground is known; null otherwise. */
    lint: LintResult | null;
    diagnostics: Diagnostic[];
    notChecked: Array<"clearance" | "data-edge">;
}
export declare class TourError extends Error {
    readonly diagnostics: PlanDiagnostic[];
    constructor(diagnostics: PlanDiagnostic[]);
}
export interface TourOptions {
    viewport: Viewport;
    world?: World;
    /** The camera the first shot starts from (what it does not state is kept from here). Default: a view of the first shot's place. */
    start?: CameraState;
}
/** A director plan (`beats`) or a shot script (`shots`), compiled. */
export declare function compileTour(input: DirectorPlan | {
    shots: unknown[];
}, o: TourOptions): Tour;
/** Revisions in words on a plan, relative to what its tour does now; compile the result again to see it. */
export declare function reviseTour(plan: DirectorPlan, revisions: readonly Revision[], tour: Pick<Tour, "reports">): RevisionResult;
