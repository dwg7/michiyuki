/**
 * michiyuki: tours over a map, from a plan in words and screen terms to a camera at every second, checked before it plays.
 * This is the package entry point; nothing in `src/` imports anything outside it (test/boundary.test.ts).
 * 0.x: the names may change.
 *
 * `tour.ts` is the short way in (`compileTour`, `reviseTour`); the rest are the layers it is made of.
 * Comments naming experiments (E053) and decisions (D32) refer to dwg7/dorayaki, where this code was developed.
 */
export * from "./tour.js";
export { TRACK_LIMITS } from "./limits.js";
export * from "./camera.js";
export * from "./track-motion.js";
export * from "./shot-player.js";
export * from "./shot-packing.js";
export * from "./shot-control.js";
export * from "./director-plan.js";
export * from "./plan-revise.js";
export * from "./flight-log.js";
export * from "./tour-lint.js";
export * from "./ground.js";
export * from "./tiles-status.js";
export * from "./tour-track.js";
