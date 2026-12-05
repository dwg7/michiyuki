/**
 * E031: a flight log of a tour before it plays — how the camera would move, from the player's own timeline (no DOM). The timeline is
 * sampled every `dt` seconds; the camera's place is the look-at point moved back by the horizontal stand-off against the bearing and up
 * by the height above it (the MapLibre approximation of shot-player.ts). From it: speed, acceleration and jerk of the camera, the turn
 * rates of the bearing and the pitch, and the speed of the look-at point. A jump faster than `cutSpeed` (a cut between shots) is counted
 * as a cut and left out of the rates. Terms: *bearing* is the MapLibre bearing (the direction the camera looks, from north, clockwise);
 * *pitch* is degrees from straight down. Without terrain the look-at height is the timeline's `elevation` or 0.
 */
import { type Timeline } from "./shot-player.js";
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
        jump: number;
    }>;
}
/** The camera every `dt` seconds. */
export declare function sampleFlight(timeline: Timeline, dt?: number): FlightSample[];
/** Rates from the samples (finite differences); jumps faster than `cutSpeed` m/s are cuts. */
export declare function flightStats(s: readonly FlightSample[], cutSpeed?: number): FlightStats;
