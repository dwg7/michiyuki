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
export const DEFAULT_LIMITS: Limits = { maxBearingRateDps: 15 };

/** E031: a track's motion where the script does not say. */
export const DEFAULT_TRACK_MOTION: TrackMotion = { cruise: 40, lateralAccel: 4, accel: 2, headingRate: 15, radius: 40, timeScale: 1, window: 25 };

/** An orbit's turn rate, degrees per second (a plan's `max_bearing_rate_dps`). */
export const DEFAULT_MAX_BEARING_RATE_DPS = 3;
/** E059: an eye's limits: speed (m/s) and acceleration (m/s²) of the camera, turn rates of the bearing and the pitch (degrees per second). */
export const EYE_LIMITS = { speed_mps: 10, accel_mps2: 2.5, bearing_dps: 15, pitch_dps: 10 };
/** E057: the steepest climb or descent of a follow's camera, metres per metre of line. */
export const FOLLOW_MAX_GRADIENT = 0.15;
/** E058: the largest vertical acceleration a follow's speed allows where its path bends up or down, m/s². */
export const FOLLOW_VERTICAL_ACCEL = 2.5;

/**
 * The limits a compiled plan writes into its tracks' `motion`, at pace 1 (accelerations grow with pace², rates with pace):
 * accelerations in m/s², rates in degrees per second. `gazeRate` is how fast a follow's gaze may turn.
 */
export const TRACK_LIMITS = {
  follow: { lateralAccel: 3, accel: 2.5, headingRate: 10, gazeRate: 15 },
  travel: { lateralAccel: 3, accel: 2.5, headingRate: 10 },
  orbit: { lateralAccel: 2, accel: 1 },
} as const;
