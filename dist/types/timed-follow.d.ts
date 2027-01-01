/**
 * A follow that takes the seconds it is given (`stops` on a plan's follow): along a long line in a stated time, low and slow at the
 * stops, high and fast between them, going round a stop on the side asked for and never standing still.
 *
 * - **Time.** The stops' `hold_s` are set aside first; what is left is shared among the ways between them. There the speed is one
 *   multiple of the height all along (the flow: heights per second), so the ground goes by at an even rate however high the camera is;
 *   only the way round a stop is slower, since going round turns the camera.
 * - **Height.** From a stop the camera climbs at `CLIMB` toward a top height and comes down the same way to the next. The top is the
 *   lowest, from the framing's height up, that keeps the flow within `FLOW`. When even the highest top cannot keep it under `MAX_FLOW`,
 *   the stop with the lowest priority is dropped and named.
 * - **Line.** Smoothed over a width that grows with the height. Smoothing draws an arc inward, so an arc round a stop is laid wider first.
 * - **Gaze.** Ahead along the line, and at the stop while it is held, unless the stop asks for the gaze to stay ahead. A stop on the line
 *   or close beside it is held from before it and let go of as the camera comes over it: it is not followed down and out behind. Its turning is capped by averaging a chase run forward and one run
 *   backward: it starts to turn early and ends late, instead of lagging behind. That early start is not allowed to leave a stop gone
 *   round before its hold ends (#90): while it is held, half a second at each end aside, the gaze stays within `HOLD_DEG` of it, and
 *   the turn away begins half a second before the hold ends at the earliest, at up to `LEAVE_DPS`. A hold that cannot be kept that
 *   well is named, with the seconds lost.
 *
 * Plain geometry in a local plane in metres; what comes out is the rows of a `poses` shot. The plane has one scale to the east for the whole
 * line, so away from that latitude it is stretched: the gaze is therefore measured at the latitude of each pose (`sight`). Lengths along the
 * line, and with them the speeds, are still the plane's.
 */
import type { PoseRow } from "./shot-player.js";
/** Heights flown per second between stops: the most when the top height can still go up, and the most at all. */
export declare const FLOW = 2.4;
export declare const MAX_FLOW = 3.3;
/** The highest a timed follow goes, metres above the ground, unless its framing is higher. */
export declare const TOP_M = 26000;
export interface TimedStop {
    name: string;
    at: readonly [number, number];
    /** Height of the camera above the ground there, metres. */
    height: number;
    hold: number;
    /** The side of the stop the camera passes on; undefined: it stays on the line. */
    pass?: "sea" | "land" | "left" | "right";
    radius?: number;
    priority: number;
    /** Metres above sea level the gaze goes to; default the ground there. */
    alt?: number;
    /** The gaze stays along the line: the camera only comes down and slows. */
    ahead?: boolean;
}
export interface TimedFollowInput {
    line: ReadonlyArray<readonly number[]>;
    seconds: number;
    /** The height between stops (raised when the time asks for it) and the pitch of the gaze along the line. */
    height: number;
    pitch: number;
    stops: readonly TimedStop[];
    ground: (lng: number, lat: number) => number | null;
    isSea: (lng: number, lat: number) => boolean;
}
export interface TimedFollow {
    step_s: number;
    eyes: PoseRow[];
    /** Length flown, metres; the top height; the flow between stops, heights per second. */
    length: number;
    top: number;
    flow: number;
    /** The stops kept, with the seconds each is held. */
    stops: Array<{
        name: string;
        from_s: number;
        to_s: number;
    }>;
    /** Here and below the stops themselves, as given: a name does not tell two stops at one subject apart. */
    dropped: TimedStop[];
    minClearance: number;
    /** Poses whose ground is unknown. */
    unknownGround: number;
    /** Stops asked to be passed over the sea (or land) whose hold is not all over it, and stops hidden by the ground while held. */
    wrongSide: TimedStop[];
    hidden: TimedStop[];
    /** Stops gone round whose gaze was more than `HOLD_DEG` off them for `lost` seconds of the hold, its ends aside (#90). */
    unheld: Array<{
        stop: TimedStop;
        lost: number;
    }>;
}
export declare function timedFollow(o: TimedFollowInput): TimedFollow;
