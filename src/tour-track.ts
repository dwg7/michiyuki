/**
 * Where a tour goes, before it is played: the camera sampled along the timeline (it is a function of time), as places and heights.
 */
import { EARTH_CIRCUMFERENCE_METRES } from "./camera.js";
import { sampleTimeline, type Timeline } from "./shot-player.js";

export interface TrackPoint {
  /** Tour seconds. */
  t: number;
  /** The point under the camera. */
  lng: number;
  lat: number;
  /** The camera's height, metres above sea level (the look-at point's height taken as 0 where the timeline does not set it). */
  up: number;
  /** The look-at point and its height. */
  look: { lng: number; lat: number; up: number };
}

const DEG = Math.PI / 180;
const M_PER_DEG = (EARTH_CIRCUMFERENCE_METRES / 360);

export function trackPointAt(timeline: Timeline, t: number): TrackPoint {
  const c = sampleTimeline(timeline, t).camera;
  const out = c.distance * Math.sin(c.pitch * DEG), base = c.elevation ?? 0;
  return {
    t,
    lng: c.lng - (out * Math.sin(c.bearing * DEG)) / (M_PER_DEG * Math.cos(c.lat * DEG)),
    lat: c.lat - (out * Math.cos(c.bearing * DEG)) / M_PER_DEG,
    up: base + c.distance * Math.cos(c.pitch * DEG),
    look: { lng: c.lng, lat: c.lat, up: base },
  };
}

/** The whole tour every `step` seconds (at most `max` points), both ends included. */
export function tourTrack(timeline: Timeline, step = 0.2, max = 6000): TrackPoint[] {
  const n = Math.max(1, Math.min(max - 1, Math.ceil(timeline.duration / step)));
  return Array.from({ length: n + 1 }, (_, i) => trackPointAt(timeline, (timeline.duration * i) / n));
}
