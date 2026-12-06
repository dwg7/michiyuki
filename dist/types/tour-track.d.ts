import { type Timeline } from "./shot-player.js";
export interface TrackPoint {
    /** Tour seconds. */
    t: number;
    /** The point under the camera. */
    lng: number;
    lat: number;
    /** The camera's height, metres above sea level (the look-at point's height taken as 0 where the timeline does not set it). */
    up: number;
    /** The look-at point and its height. */
    look: {
        lng: number;
        lat: number;
        up: number;
    };
}
export declare function trackPointAt(timeline: Timeline, t: number): TrackPoint;
/** The whole tour every `step` seconds (at most `max` points), both ends included. */
export declare function tourTrack(timeline: Timeline, step?: number, max?: number): TrackPoint[];
