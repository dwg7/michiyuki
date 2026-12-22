import { DEFAULT_TRACK_MOTION } from "./limits.js";
/**
 * E031 (proposed, measured before it is kept): a track that moves like a planned flight. Two pure steps on the path in local metres:
 *
 * 1. `roundCorners`: each corner is replaced by a quadratic curve that starts and ends `radius` metres (at most half of each
 *    neighbouring segment) before and after it, so the camera's path has no kinks (Litchi's "curve size", in spirit).
 * 2. `speedProfile`: the speed along the path is the largest that keeps, at every point, the speed under a cruise speed, the sideways
 *    acceleration v² κ under `lateralAccel`, the heading rate v κ under `headingRate`, and the change of speed under `accel`
 *    (a forward and a backward pass; starting and ending at rest). The tour's seconds then come out of the plan instead of being
 *    written by hand. Jerk is not limited (an acceleration limit first; measured before anything more).
 *
 * All limits are experimental parameters to be judged by eye, not the performance of any aircraft.
 */
export interface TrackMotion {
    /** Cruise speed on straight parts, m/s. */
    cruise: number;
    /** Largest sideways acceleration in turns, m/s². */
    lateralAccel: number;
    /** Largest change of speed, m/s². */
    accel: number;
    /** Largest heading change, degrees per second. */
    headingRate: number;
    /** Corner rounding: the curve starts this many metres before a corner (0: none). */
    radius: number;
    /**
     * Playback rate (hfu, 2026-11-28: drone footage is often shown fast-forward): the planned flight keeps its shape and is shown
     * `timeScale` times faster (2: half the seconds). Speeds and turn rates seen on screen are the planned ones times this.
     */
    timeScale: number;
    /**
     * Metres either way over which the direction of travel is smoothed, for the planned speed and for the camera's side and tangent
     * (default 25). A turn reads as spread over about twice this, so a street-level track, with corners of a few metres, needs a
     * few metres here to slow for them.
     */
    window: number;
    /** Largest turn of the gaze (the direction from the camera to what it looks at), degrees per second; none when left out. */
    gazeRate?: number;
}
export { DEFAULT_TRACK_MOTION };
type P = [number, number];
/** Corners replaced by quadratic curves (8 segments each); values carried along by `extra` are interpolated the same way. */
export declare function roundCorners(xy: readonly P[], extra: readonly number[], radius: number): {
    xy: P[];
    extra: number[];
};
/** Arc length at each vertex. */
export declare function arcLengths(xy: readonly P[]): number[];
/**
 * The segment holding arc length `c`: the first index i ≥ 1 with `arc[i] ≥ c`, by binary search (the arc lengths are
 * sorted). A walk from the start for every look-up made a long path — a whole flight, hundreds of thousands of
 * points — take minutes to plan; this finds the same segment.
 */
export declare function segmentAt(arc: readonly number[], c: number): number;
/**
 * The time along the path, by arc length, for a stretch from `s0` to `s1` of the path (the part the camera's base point travels):
 * returns increasing times and arc lengths sampled every `step` metres, starting and ending at rest. `caps` (optional, one per vertex of
 * `xy`): a speed limit at each waypoint, so one track can fly fast and high in one part and slow and low in another.
 */
export declare function speedProfile(xy: readonly P[], s0: number, s1: number, m: TrackMotion, step?: number, window?: number, caps?: readonly number[], gaze?: (s: number) => number): {
    t: number[];
    s: number[];
    v: number[];
};
/**
 * Arc length at time `time` (clamped). With the planned speeds (`v`) the speed changes evenly between two samples, so a slow start
 * or stop is not a flight of steps; without them the arc length is linear between samples.
 */
export declare function arcAt(profile: {
    t: readonly number[];
    s: readonly number[];
    v?: readonly number[];
}, time: number): number;
