/**
 * E031: a flight log of a tour before it plays — how the camera would move, from the player's own timeline (no DOM). The timeline is
 * sampled every `dt` seconds; the camera's place is the look-at point moved back by the horizontal stand-off against the bearing and up
 * by the height above it (the MapLibre approximation of shot-player.ts). From it: speed, acceleration and jerk of the camera, the turn
 * rates of the bearing and the pitch, and the speed of the look-at point. A cut is a jump at a joint of the script: the camera at the
 * end of one shot is not where the next begins (`CUT_JUMP_M`, `CUT_TURN_DEG`), with no smooth joint over it. The step across a cut is listed
 * in `cuts` and left out of the rates. Within a shot nothing is a cut, however fast: a fast flight is measured as fast. Terms: *bearing* is the MapLibre bearing (the direction the camera looks, from north, clockwise);
 * *pitch* is degrees from straight down. Without terrain the look-at height is the timeline's `elevation` or 0.
 */
import { type Timeline } from "./shot-player.js";
/** A joint is a cut when the camera jumps farther than this, metres, */
export declare const CUT_JUMP_M = 1;
/** or turns (bearing or pitch) more than this, degrees. */
export declare const CUT_TURN_DEG = 0.5;
export interface FlightSample {
    t: number;
    shot: number;
    /** Camera place, metres east and north of the first sample's look-at point, and height. */
    e: number;
    n: number;
    up: number;
    bearing: number;
    pitch: number;
    /** Look-at point, metres east and north (same origin). */
    le: number;
    ln: number;
    /** The cuts between the sample before and this one (`sampleFlight`): when, how far the camera jumps (metres) and turns (degrees). */
    cuts?: Array<{
        t: number;
        shot: number;
        jump: number;
        turn: number;
    }>;
}
export interface FlightStats {
    /** Per shot index (and -1 for the whole tour): maxima, and the mean speed. */
    shots: Array<{
        shot: number;
        maxSpeed: number;
        meanSpeed: number;
        maxAccel: number;
        maxJerk: number;
        maxBearingRate: number;
        maxPitchRate: number;
        maxLookSpeed: number;
        minHeight: number;
        maxPitch: number;
    }>;
    cuts: Array<{
        t: number;
        shot: number;
        jump: number;
        turn: number;
    }>;
}
/** The camera every `dt` seconds. */
export declare function sampleFlight(timeline: Timeline, dt?: number): FlightSample[];
/**
 * Rates from the samples (finite differences), leaving out the steps across the samples' cuts. A `cutSpeed` (metres per second) also leaves
 * out any step faster than it, for samples that did not come from a script; by default nothing is judged by speed.
 */
export declare function flightStats(s: readonly FlightSample[], cutSpeed?: number): FlightStats;
