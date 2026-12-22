/**
 * The comfort limits, in one place: how fast a camera may turn, speed up, climb. The compiler plans within them, the player's
 * track planner uses them as defaults, and `check()` judges a tour against `DEFAULT_LIMITS`. All are experimental values judged
 * by eye, not the performance of any aircraft.
 */
import type { TrackMotion } from "./track-motion.js";
/** What `check()` judges. Only the turning has a default: the others are judged when the caller gives them (a fast tour is often meant). */
export interface Limits {
    /** The camera's turning, degrees per second (director.md's comfort limit). */
    maxBearingRateDps: number;
    /** The camera's speed, m/s. */
    maxSpeedMps?: number;
    /** The camera's acceleration, m/s². */
    maxAccelMps2?: number;
    /** The camera's jerk, m/s³. */
    maxJerkMps3?: number;
}
export declare const DEFAULT_LIMITS: Limits;
/** E031: a track's motion where the script does not say. */
export declare const DEFAULT_TRACK_MOTION: TrackMotion;
/** An orbit's turn rate, degrees per second (a plan's `max_bearing_rate_dps`). */
export declare const DEFAULT_MAX_BEARING_RATE_DPS = 3;
/** E059: an eye's limits: speed (m/s) and acceleration (m/s²) of the camera, turn rates of the bearing and the pitch (degrees per second). */
export declare const EYE_LIMITS: {
    speed_mps: number;
    accel_mps2: number;
    bearing_dps: number;
    pitch_dps: number;
};
/** E057: the steepest climb or descent of a follow's camera, metres per metre of line. */
export declare const FOLLOW_MAX_GRADIENT = 0.15;
/** E058: the largest vertical acceleration a follow's speed allows where its path bends up or down, m/s². */
export declare const FOLLOW_VERTICAL_ACCEL = 2.5;
/**
 * The limits a compiled plan writes into its tracks' `motion`, at pace 1 (accelerations grow with pace², rates with pace):
 * accelerations in m/s², rates in degrees per second. `gazeRate` is how fast a follow's gaze may turn.
 */
export declare const TRACK_LIMITS: {
    readonly follow: {
        readonly lateralAccel: 3;
        readonly accel: 2.5;
        readonly headingRate: 10;
        readonly gazeRate: 15;
    };
    readonly travel: {
        readonly lateralAccel: 3;
        readonly accel: 2.5;
        readonly headingRate: 10;
    };
    readonly orbit: {
        readonly lateralAccel: 2;
        readonly accel: 1;
    };
};
