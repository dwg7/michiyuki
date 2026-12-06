/**
 * Smooth joints between shots (`join_s`). Each shot of a timeline starts from rest and ends at rest, so a joint is a stop: the camera
 * slows to nothing at the end of one shot and sets off again for the next, or jumps when they do not meet. Over a window centred on the
 * joint the camera instead follows one cubic Hermite curve from where the shot before is, with the speed it has there, to where the
 * shot after will be, with the speed it will have: positions and speeds are kept at both ends of the window, nothing stops, and a
 * jump becomes a flight. The blended quantities are the camera's own place (longitude, latitude, height), its bearing and pitch, and the
 * logarithm of its distance to the look-at point; the look-at point follows from them.
 */
import type { CameraState } from "./shot-player.js";

const DEG = Math.PI / 180;
const M_PER_DEG = (40075016.68557849 / 360);
/** The camera as the vector that is blended: [lng, lat, up, bearing, pitch, ln distance] of the camera's own place. */
type Vec = [number, number, number, number, number, number];

export interface JointBlend {
  /** The window, seconds from the start of the script. */
  from: number;
  to: number;
  p0: Vec; m0: Vec; p1: Vec; m1: Vec;
  /** Whether the look-at height is carried (both ends have one). */
  elevation: boolean;
}

function toVec(c: CameraState): Vec {
  const out = c.distance * Math.sin(c.pitch * DEG), base = c.elevation ?? 0;
  return [
    c.lng - (out * Math.sin(c.bearing * DEG)) / (M_PER_DEG * Math.cos(c.lat * DEG)),
    c.lat - (out * Math.cos(c.bearing * DEG)) / M_PER_DEG,
    base + c.distance * Math.cos(c.pitch * DEG), c.bearing, c.pitch, Math.log(c.distance),
  ];
}

function fromVec(v: Vec, elevation: boolean): CameraState {
  const distance = Math.exp(v[5]), pitch = Math.min(89.5, Math.max(0, v[4])), out = distance * Math.sin(pitch * DEG);
  return {
    lng: v[0] + (out * Math.sin(v[3] * DEG)) / (M_PER_DEG * Math.cos(v[1] * DEG)),
    lat: v[1] + (out * Math.cos(v[3] * DEG)) / M_PER_DEG,
    distance, pitch, bearing: v[3],
    ...(elevation ? { elevation: v[2] - distance * Math.cos(pitch * DEG) } : {}),
  };
}

/** The bearing of `b` as the angle nearest to `a` (they differ by less than a half turn). */
const near = (a: number, b: number): number => b + 360 * Math.round((a - b) / 360);

/**
 * The window of a joint at `t` of `window` seconds (at most `maxHalf` either side), sampled from `sample`, the shots as they are without
 * any blending.
 */
export function blendOf(sample: (t: number) => CameraState, t: number, window: number, maxHalf: number): JointBlend | undefined {
  const half = Math.min(window / 2, maxHalf);
  if (!(half > 0)) return undefined;
  const a = t - half, b = t + half, h = Math.min(0.05, half / 4);
  const at = (time: number, ref?: Vec): Vec => {
    const v = toVec(sample(time));
    if (ref) v[3] = near(ref[3], v[3]);
    return v;
  };
  const p0 = at(a), p1 = at(b, p0);
  const before = at(a - h, p0), after = at(a + h, p0), before1 = at(b - h, p1), after1 = at(b + h, p1);
  const m0 = p0.map((_, i) => (after[i]! - before[i]!) / (2 * h)) as Vec;
  const m1 = p1.map((_, i) => (after1[i]! - before1[i]!) / (2 * h)) as Vec;
  const elevation = sample(a).elevation !== undefined && sample(b).elevation !== undefined;
  return { from: a, to: b, p0, m0, p1, m1, elevation };
}

/** The camera at `time` inside a window. */
export function blended(j: JointBlend, time: number): CameraState {
  const L = j.to - j.from, s = Math.min(1, Math.max(0, (time - j.from) / L)), s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  const v = j.p0.map((_, i) => h00 * j.p0[i]! + h10 * L * j.m0[i]! + h01 * j.p1[i]! + h11 * L * j.m1[i]!) as Vec;
  return fromVec(v, j.elevation);
}
