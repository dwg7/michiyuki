/**
 * Smooth joints between shots (`join_s`). Each shot of a timeline starts from rest and ends at rest, so a joint is a stop: the camera
 * slows to nothing at the end of one shot and sets off again for the next, or jumps when they do not meet. Over a window centred on the
 * joint the camera instead follows one cubic Hermite curve from where the shot before is, with the speed it has there, to where the
 * shot after will be, with the speed it will have: positions and speeds are kept at both ends of the window, nothing stops, and a
 * jump becomes a flight. The blended quantities are the camera's own place (longitude, latitude, height), its bearing and pitch, and the
 * logarithm of its distance to the look-at point; the look-at point follows from them.
 */
import type { CameraState } from "./shot-player.js";
/** The camera as the vector that is blended: [lng, lat, up, bearing, pitch, ln distance] of the camera's own place. */
type Vec = [number, number, number, number, number, number];
export interface JointBlend {
    /** The window, seconds from the start of the script. */
    from: number;
    to: number;
    p0: Vec;
    m0: Vec;
    p1: Vec;
    m1: Vec;
    /** Whether the look-at height is carried (both ends have one). */
    elevation: boolean;
}
/**
 * The window of a joint at `t` of `window` seconds (at most `maxHalf` either side), sampled from `sample`, the shots as they are without
 * any blending.
 */
export declare function blendOf(sample: (t: number) => CameraState, t: number, window: number, maxHalf: number): JointBlend | undefined;
/** The camera at `time` inside a window. */
export declare function blended(j: JointBlend, time: number): CameraState;
export {};
