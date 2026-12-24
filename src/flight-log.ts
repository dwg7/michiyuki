/**
 * E031: a flight log of a tour before it plays — how the camera would move, from the player's own timeline (no DOM). The timeline is
 * sampled every `dt` seconds; the camera's place is the look-at point moved back by the horizontal stand-off against the bearing and up
 * by the height above it (the MapLibre approximation of shot-player.ts). From it: speed, acceleration and jerk of the camera, the turn
 * rates of the bearing and the pitch, and the speed of the look-at point. A cut is a jump at a joint of the script: the camera at the
 * end of one shot is not where the next begins (`CUT_JUMP_M`, `CUT_TURN_DEG`), with no smooth joint over it. The step across a cut is listed
 * in `cuts` and left out of the rates. Within a shot nothing is a cut, however fast: a fast flight is measured as fast. Terms: *bearing* is the MapLibre bearing (the direction the camera looks, from north, clockwise);
 * *pitch* is degrees from straight down. Without terrain the look-at height is the timeline's `elevation` or 0.
 */
import { sampleTimeline, type CameraState, type Timeline } from "./shot-player.js";

const DEG = Math.PI / 180;
const R = 6378137;
/** A joint is a cut when the camera jumps farther than this, metres, */
export const CUT_JUMP_M = 1;
/** or turns (bearing or pitch) more than this, degrees. */
export const CUT_TURN_DEG = 0.5;

export interface FlightSample {
  t: number;
  shot: number;
  /** Camera place, metres east and north of the first sample's look-at point, and height. */
  e: number; n: number; up: number;
  bearing: number; pitch: number;
  /** Look-at point, metres east and north (same origin). */
  le: number; ln: number;
  /** The cuts between the sample before and this one (`sampleFlight`): when, how far the camera jumps (metres) and turns (degrees). */
  cuts?: Array<{ t: number; shot: number; jump: number; turn: number }>;
}

export interface FlightStats {
  /** Per shot index (and -1 for the whole tour): maxima, and the mean speed. */
  shots: Array<{ shot: number; maxSpeed: number; meanSpeed: number; maxAccel: number; maxJerk: number; maxBearingRate: number; maxPitchRate: number; maxLookSpeed: number; minHeight: number; maxPitch: number }>;
  cuts: Array<{ t: number; shot: number; jump: number; turn: number }>;
}

/** Where a camera stands: metres east and north of (`lng0`, `lat0`), and its height; and its look-at point. */
function placeOf(c: CameraState, lng0: number, lat0: number): { e: number; n: number; up: number; le: number; ln: number } {
  const le = (c.lng - lng0) * R * DEG * Math.cos(lat0 * DEG), ln = (c.lat - lat0) * R * DEG;
  const h = c.distance * Math.sin(c.pitch * DEG), v = c.distance * Math.cos(c.pitch * DEG);
  return { e: le - h * Math.sin(c.bearing * DEG), n: ln - h * Math.cos(c.bearing * DEG), up: (c.elevation ?? 0) + v, le, ln };
}

/** The cut at the start of shot `k`, if the camera jumps there. */
function cutAt(timeline: Timeline, k: number): { t: number; shot: number; jump: number; turn: number } | null {
  const before = timeline.segments[k - 1]!, after = timeline.segments[k]!;
  if (timeline.joints?.some((j) => after.start > j.from && after.start < j.to)) return null;
  const a = before.at(1), b = after.at(0);
  const p = placeOf(a, a.lng, a.lat), q = placeOf(b, a.lng, a.lat);
  const jump = Math.hypot(q.e - p.e, q.n - p.n, q.up - p.up);
  const turned = Math.max(Math.abs(turn(a.bearing, b.bearing)), Math.abs(b.pitch - a.pitch));
  return jump > CUT_JUMP_M || turned > CUT_TURN_DEG ? { t: after.start, shot: k, jump, turn: turned } : null;
}

/** The camera every `dt` seconds. */
export function sampleFlight(timeline: Timeline, dt = 0.1): FlightSample[] {
  const out: FlightSample[] = [];
  const first = sampleTimeline(timeline, 0).camera;
  const lat0 = first.lat, lng0 = first.lng;
  let shot = -1;
  for (let t = 0; t <= timeline.duration + 1e-9; t += dt) {
    const { camera: c, index } = sampleTimeline(timeline, t);
    const cuts: NonNullable<FlightSample["cuts"]> = [];
    if (out.length) for (let k = shot + 1; k <= index; k++) { const cut = cutAt(timeline, k); if (cut) cuts.push(cut); }
    shot = index;
    out.push({ t, shot: index, ...placeOf(c, lng0, lat0), bearing: c.bearing, pitch: c.pitch, ...(cuts.length ? { cuts } : {}) });
  }
  return out;
}

/** Bearing difference the short way round, degrees. */
const turn = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;

/**
 * Rates from the samples (finite differences), leaving out the steps across the samples' cuts. A `cutSpeed` (metres per second) also leaves
 * out any step faster than it, for samples that did not come from a script; by default nothing is judged by speed.
 */
export function flightStats(s: readonly FlightSample[], cutSpeed = Infinity): FlightStats {
  const n = s.length;
  if (n < 2) return { shots: [], cuts: [] };
  const dt = s[1]!.t - s[0]!.t;
  const speed: number[] = [], cut: boolean[] = [];
  const cuts: FlightStats["cuts"] = [];
  for (let i = 1; i < n; i++) {
    const d = Math.hypot(s[i]!.e - s[i - 1]!.e, s[i]!.n - s[i - 1]!.n, s[i]!.up - s[i - 1]!.up);
    const joints = s[i]!.cuts ?? [], fast = d / dt > cutSpeed;
    const isCut = joints.length > 0 || fast;
    cut.push(isCut); speed.push(isCut ? NaN : d / dt);
    for (const c of joints) cuts.push({ t: +c.t.toFixed(2), shot: c.shot, jump: Math.round(c.jump), turn: +c.turn.toFixed(1) });
    if (!joints.length && fast) cuts.push({ t: +s[i]!.t.toFixed(2), shot: s[i]!.shot, jump: Math.round(d), turn: +Math.abs(turn(s[i - 1]!.bearing, s[i]!.bearing)).toFixed(1) });
  }
  // Acceleration from velocity vectors, jerk from acceleration (both skip samples next to a cut).
  const vel = (i: number): [number, number, number] => [(s[i]!.e - s[i - 1]!.e) / dt, (s[i]!.n - s[i - 1]!.n) / dt, (s[i]!.up - s[i - 1]!.up) / dt];
  const acc: number[] = new Array(n).fill(NaN), accV: Array<[number, number, number] | undefined> = new Array(n);
  for (let i = 2; i < n; i++) {
    if (cut[i - 1] || cut[i - 2]) continue;
    const a = vel(i), b = vel(i - 1);
    accV[i] = [(a[0] - b[0]) / dt, (a[1] - b[1]) / dt, (a[2] - b[2]) / dt];
    acc[i] = Math.hypot(...accV[i]!);
  }
  const jerk: number[] = new Array(n).fill(NaN);
  for (let i = 3; i < n; i++) if (accV[i] && accV[i - 1]) jerk[i] = Math.hypot(accV[i]![0] - accV[i - 1]![0], accV[i]![1] - accV[i - 1]![1], accV[i]![2] - accV[i - 1]![2]) / dt;
  const rows = new Map<number, FlightStats["shots"][number] & { sum: number; count: number }>();
  const row = (k: number) => {
    let r = rows.get(k);
    if (!r) { r = { shot: k, maxSpeed: 0, meanSpeed: 0, maxAccel: 0, maxJerk: 0, maxBearingRate: 0, maxPitchRate: 0, maxLookSpeed: 0, minHeight: Infinity, maxPitch: 0, sum: 0, count: 0 }; rows.set(k, r); }
    return r;
  };
  for (let i = 1; i < n; i++) {
    for (const k of [s[i]!.shot, -1]) {
      const r = row(k);
      r.minHeight = Math.min(r.minHeight, s[i]!.up);
      r.maxPitch = Math.max(r.maxPitch, s[i]!.pitch);
      if (cut[i - 1]) continue;
      const v = speed[i - 1]!;
      r.maxSpeed = Math.max(r.maxSpeed, v); r.sum += v; r.count++;
      if (Number.isFinite(acc[i]!)) r.maxAccel = Math.max(r.maxAccel, acc[i]!);
      if (Number.isFinite(jerk[i]!)) r.maxJerk = Math.max(r.maxJerk, jerk[i]!);
      r.maxBearingRate = Math.max(r.maxBearingRate, Math.abs(turn(s[i - 1]!.bearing, s[i]!.bearing)) / dt);
      r.maxPitchRate = Math.max(r.maxPitchRate, Math.abs(s[i]!.pitch - s[i - 1]!.pitch) / dt);
      r.maxLookSpeed = Math.max(r.maxLookSpeed, Math.hypot(s[i]!.le - s[i - 1]!.le, s[i]!.ln - s[i - 1]!.ln) / dt);
    }
  }
  const shots = [...rows.values()].sort((a, b) => a.shot - b.shot).map(({ sum, count, ...r }) => ({ ...r, meanSpeed: count ? sum / count : 0 }));
  return { shots, cuts };
}
