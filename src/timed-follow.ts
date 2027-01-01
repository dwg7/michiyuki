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

type P = [number, number];
const DEG = Math.PI / 180, M_PER_DEG = 40075016.68557849 / 360;
/** Metres climbed per metre flown between stops. */
const CLIMB = 0.35;
/** Heights flown per second between stops: the most when the top height can still go up, and the most at all. */
export const FLOW = 2.4;
export const MAX_FLOW = 3.3;
/** The highest a timed follow goes, metres above the ground, unless its framing is higher. */
export const TOP_M = 26_000;
/** Seconds to set off and to come to rest. */
const RAMP_S = 1.5;
/** The line is smoothed over this many heights (the Gaussian's sigma), at most `SMOOTH_MAX_M`. */
const SMOOTH_HEIGHTS = 1.5, SMOOTH_MAX_M = 4000;
/** The radius round a stop, in heights, when the stop gives none. */
const ROUND_HEIGHTS = 2.8;
/** The fastest a held stop is gone round, and the gaze turned, degrees per second (chosen on a 610 km coast at 1280x720 and 375x812). */
const ROUND_DPS = 20, GAZE_DPS = 44;
/** Seconds the gaze takes to come to a stop before it is held, and to go back after. */
const SWING_IN_S = 3.4, SWING_OUT_S = 3.4;
/** For a stop held to the end of the flight the gaze comes this much sooner: an arrival is on its goal from the start of its hold. */
const ARRIVE_LEAD_S = 1;
/** A stop gone round whose hold would begin with the gaze more than `LATE_DEG` off is turned to sooner, by steps up to `LEAD_MAX_S`, if
 * that is enough to be there in time; otherwise it is left as it is. */
const LATE_DEG = 10, LEAD_STEP_S = 0.5, LEAD_MAX_S = 3;
/** A stop gone round is held within this many degrees, half a second at each end of its hold aside (#90); the turn away from it
 * begins that half second before the hold ends at the earliest, and turns at most this fast. */
const HOLD_DEG = 5, HOLD_EDGE_S = 0.5, LEAVE_DPS = 49;
/** How many times slower the way round a stop is flown outside its hold: the first of these the seconds allow. It reaches this many radii out. */
const ROUND_SLOWER = [2, 1.5, 1] as const, ROUND_REACH = 1.5;
/** A looked-at stop near the line is held from this far before it, in heights of the camera; nearer than `LET_GO` the gaze leaves it. */
const HOLD_FROM = 2.4, LET_GO = [1.7, 0.8] as const;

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
  stops: Array<{ name: string; from_s: number; to_s: number }>;
  /** Here and below the stops themselves, as given: a name does not tell two stops at one subject apart. */
  dropped: TimedStop[];
  minClearance: number;
  /** Poses whose ground is unknown. */
  unknownGround: number;
  /** Stops asked to be passed over the sea (or land) whose hold is not all over it, and stops hidden by the ground while held. */
  wrongSide: TimedStop[];
  hidden: TimedStop[];
  /** Stops gone round whose gaze was more than `HOLD_DEG` off them for `lost` seconds of the hold, its ends aside (#90). */
  unheld: Array<{ stop: TimedStop; lost: number }>;
}

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const smooth = (x: number): number => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c); };
const turn = (a: number): number => ((((a + 180) % 360) + 360) % 360) - 180;
const gap = (a: P, b: P): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
const headingOf = (from: P, to: P): number => Math.atan2(to[0] - from[0], to[1] - from[1]) / DEG;

/** Points `step` metres apart (nearly: a whole number of steps) along a polyline. */
function resample(p: readonly P[], step: number): P[] {
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1]! + gap(p[i - 1]!, p[i]!));
  const L = s[s.length - 1]!, n = Math.max(2, Math.round(L / step)), out: P[] = [];
  for (let k = 0, i = 1; k <= n; k++) {
    const d = (L * k) / n;
    while (i < p.length - 1 && s[i]! < d) i++;
    const f = (d - s[i - 1]!) / (s[i]! - s[i - 1]! || 1), a = p[i - 1]!, b = p[i]!;
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return out;
}

/** A Gaussian over `sigma` samples; past the ends the values go on as their mirror through the end point, so the ends stay. */
function gaussian(v: readonly number[], sigma: number): number[] {
  if (sigma < 0.3 || v.length < 3) return [...v];
  const n = v.length - 1, half = Math.ceil(3 * sigma), w: number[] = [];
  let sum = 0;
  for (let k = 0; k <= half; k++) { w.push(Math.exp(-0.5 * (k / sigma) ** 2)); sum += k ? 2 * w[k]! : w[k]!; }
  const at = (i: number): number => (i < 0 ? 2 * v[0]! - v[Math.min(n, -i)]! : i > n ? 2 * v[n]! - v[Math.max(0, 2 * n - i)]! : v[i]!);
  return v.map((x, i) => { let y = w[0]! * x; for (let k = 1; k <= half; k++) y += w[k]! * (at(i - k) + at(i + k)); return y / sum; });
}
const gaussian2 = (p: readonly P[], sigma: number): P[] => { const x = gaussian(p.map((q) => q[0]), sigma), y = gaussian(p.map((q) => q[1]), sigma); return x.map((v, i) => [v, y[i]!]); };

function nearest(p: readonly P[], q: P): number {
  let best = 0;
  for (let i = 1; i < p.length; i++) if (gap(p[i]!, q) < gap(p[best]!, q)) best = i;
  return best;
}

/** The arc round `c` at `R`, `dir` 1 clockwise (the stop on the camera's right), met and left along tangents of the line at `p[a]` and `p[b]`. */
function arcRound(p: readonly P[], c: P, R: number, dir: 1 | -1): { a: number; b: number; from: number; sweep: number } {
  const i = nearest(p, c), away = 1.8 * R;
  let a = i, b = i;
  while (a > 0 && gap(p[a]!, c) < away) a--;
  while (b < p.length - 1 && gap(p[b]!, c) < away) b++;
  const lean = (q: P): number => Math.acos(Math.min(1, R / Math.max(gap(q, c), 1))) / DEG;
  const from = headingOf(c, p[a]!) + dir * lean(p[a]!), to = headingOf(c, p[b]!) - dir * lean(p[b]!);
  return { a, b, from, sweep: (((dir * (to - from)) % 360) + 360) % 360 };
}
const onCircle = (c: P, R: number, bearing: number): P => [c[0] + R * Math.sin(bearing * DEG), c[1] + R * Math.cos(bearing * DEG)];

/** The turning of a gaze held to `most` degrees a sample: the mean of a chase from the front and one from the back. */
function steady(b: readonly number[], most: number): number[] {
  const chase = (a: readonly number[]): number[] => { let x = a[0]!; return a.map((v) => (x += clamp(v - x, -most, most))); };
  const go = chase(b), back = chase([...b].reverse()).reverse();
  return go.map((v, i) => (v + back[i]!) / 2);
}

export function timedFollow(o: TimedFollowInput): TimedFollow {
  const lat0 = o.line[o.line.length >> 1]![1]!, kx = M_PER_DEG * Math.cos(lat0 * DEG);
  const into = (q: readonly number[]): P => [q[0]! * kx, q[1]! * M_PER_DEG], out = (q: P): P => [q[0] / kx, q[1] / M_PER_DEG];
  /** The heading and the distance of `to` from `q`. The plane's metres to the east are true at `lat0` only; these are true where the camera is. */
  const sight = (q: P, to: P): { heading: number; far: number } => {
    const east = ((to[0] - q[0]) / kx) * M_PER_DEG * Math.cos(out(q)[1] * DEG), north = to[1] - q[1];
    return { heading: Math.atan2(east, north) / DEG, far: Math.hypot(east, north) };
  };
  const raw = o.line.map(into);
  const lowest = Math.min(o.height, ...o.stops.map((s) => s.height));
  let rawLength = 0;
  for (let i = 1; i < raw.length; i++) rawLength += gap(raw[i - 1]!, raw[i]!);
  const step = Math.max(rawLength / 6000, Math.min(rawLength / 400, lowest / 3));
  const kept = [...o.stops], dropped: TimedStop[] = [];
  for (;;) {
    for (const slower of ROUND_SLOWER) {
      const laid = layOut(kept, slower);
      if (laid.flow <= MAX_FLOW || (!kept.length && slower === 1)) return fly(laid);
    }
    // The least important goes; among equals the last on the line.
    const least = Math.min(...kept.map((s) => s.priority));
    for (let i = kept.length - 1; i >= 0; i--) if (kept[i]!.priority === least) { dropped.push(...kept.splice(i, 1)); break; }
  }

  /** The line with its arcs, where each stop is held, the heights and the seconds. */
  function layOut(stops: readonly TimedStop[], roundSlower: number) {
    let p = resample(raw, step);
    const arcs = stops.map((s) => {
      if (!s.pass) return null;
      const c = into(s.at), r = s.radius ?? ROUND_HEIGHTS * s.height, sigma = Math.min(SMOOTH_MAX_M, SMOOTH_HEIGHTS * s.height);
      let R = r;
      for (let k = 0; k < 20; k++) R = Math.min(2 * r, r * Math.exp((sigma * sigma) / (2 * R * R)));
      const sides = ([1, -1] as const).map((dir) => {
        const arc = arcRound(p, c, R, dir);
        let sea = 0;
        for (let k = 0; k <= 12; k++) { const q = out(onCircle(c, r, arc.from + (dir * arc.sweep * k) / 12)); if (o.isSea(q[0], q[1])) sea++; }
        return { ...arc, dir, sea };
      });
      const [clockwise, counter] = sides as [typeof sides[number], typeof sides[number]];
      // Clockwise has the stop on the right, so the camera passes on its left.
      const more = clockwise.sea === counter.sea ? (clockwise.sweep >= counter.sweep ? clockwise : counter) : clockwise.sea > counter.sea ? clockwise : counter;
      const arc = s.pass === "left" ? clockwise : s.pass === "right" ? counter : s.pass === "sea" ? more : more === clockwise ? counter : clockwise;
      const n = Math.max(6, Math.ceil((arc.sweep * DEG * R) / step));
      const round = Array.from({ length: n + 1 }, (_, k) => onCircle(c, R, arc.from + (arc.dir * arc.sweep * k) / n));
      p = resample([...p.slice(0, arc.a + 1), ...round, ...p.slice(arc.b)], step);
      const held = Math.min(arc.sweep, ROUND_DPS * s.hold);
      return { c, R, mid: onCircle(c, R, arc.from + (arc.dir * arc.sweep) / 2), half: (held * DEG * R) / 2 };
    });
    let length = 0;
    const s = [0];
    for (let i = 1; i < p.length; i++) s.push((length += gap(p[i - 1]!, p[i]!)));
    const holds = stops.map((q, i) => {
      const arc = arcs[i], k = nearest(p, arc ? arc.mid : into(q.at)), half = arc ? arc.half : 0.3 * q.height * q.hold;
      // A stop on the line, or close beside it, is seen from before it, not from over it.
      const before = arc || q.ahead ? 0 : Math.sqrt(Math.max(0, (HOLD_FROM * q.height) ** 2 - gap(p[k]!, into(q.at)) ** 2));
      const c = Math.max(Math.min(s[k]!, half), s[k]! - before);
      return { stop: q, u0: Math.max(0, c - half), u1: Math.min(length, c + half) };
    }).sort((x, y) => x.u0 - y.u0);
    for (let i = 1; i < holds.length; i++) if (holds[i]!.u0 < holds[i - 1]!.u1) { // two stops share a stretch: each gets its half
      const m = (holds[i]!.u0 + holds[i - 1]!.u1) / 2;
      holds[i - 1]!.u1 = Math.max(holds[i - 1]!.u0, m); holds[i]!.u0 = Math.min(holds[i]!.u1, m);
    }
    const near = p.map((_, i) => holds.reduce((h, q) => Math.min(h, q.stop.height + CLIMB * Math.max(0, q.u0 - s[i]!, s[i]! - q.u1)), Infinity));
    // Going round a stop turns the camera, so the way there is flown slower: how many times slower, sample by sample.
    const slower = p.map((q) => arcs.reduce((m, a) => (a ? Math.max(m, 1 + (roundSlower - 1) * smooth((ROUND_REACH * a.R - gap(q, a.c)) / (0.6 * a.R))) : m), 1));
    // The heights a way costs: metres over height, summed outside the holds. The flow is that over the seconds left for it.
    const costs = (top: number): number[] => {
      const c = [0];
      for (let i = 1; i < p.length; i++) {
        const d = s[i]! - s[i - 1]!, held = holds.reduce((x, q) => x + Math.max(0, Math.min(s[i]!, q.u1) - Math.max(s[i - 1]!, q.u0)), 0);
        c.push(c[i - 1]! + (Math.max(0, d - held) * (slower[i]! + slower[i - 1]!)) / 2 / Math.min(top, (near[i]! + near[i - 1]!) / 2));
      }
      return c;
    };
    const left = o.seconds - RAMP_S - holds.reduce((x, q) => x + q.stop.hold, 0);
    const flowAt = (top: number): number => (left > 0 ? costs(top)[p.length - 1]! / left : Infinity);
    let top = o.height;
    while (flowAt(top) > FLOW && top * 1.03 < TOP_M) top *= 1.03;
    return { p, s, length, holds, near, top, flow: flowAt(top), cost: costs(top) };
  }

  function fly(l: ReturnType<typeof layOut>): TimedFollow {
    const { p, s, length, holds, near, top, flow } = l, last = p.length - 1;
    // When each sample of the line is passed: the ways at the flow, the holds in their seconds.
    const when = s.map((u, i) => (flow > 0 ? l.cost[i]! / flow : 0) + holds.reduce((t, q) => t + q.stop.hold * (q.u1 > q.u0 ? clamp((u - q.u0) / (q.u1 - q.u0), 0, 1) : u >= q.u1 ? 1 : 0), 0));
    const total = when[last]!;
    const n = Math.max(2, Math.ceil(o.seconds / 0.05 - 1e-9)), dt = o.seconds / n, T = Array.from({ length: n + 1 }, (_, k) => k * dt);
    // Setting off and coming to rest: the seconds on the line's own clock, slower over a ramp at each end.
    const ramp = Math.min(RAMP_S, o.seconds / 2), whole = o.seconds - ramp;
    const eased = (t: number): number => { const up = (x: number): number => (x < ramp ? (x * x) / (2 * ramp) : x - ramp / 2); return ((t < o.seconds / 2 ? up(t) : whole - up(o.seconds - t)) / whole) * total; };
    let i = 1;
    const run = T.map((t) => { const x = eased(t); while (i < last && when[i]! < x) i++; const f = clamp((x - when[i - 1]!) / (when[i]! - when[i - 1]! || 1), 0, 1); return s[i - 1]! + (s[i]! - s[i - 1]!) * f; });
    const between = (v: readonly number[], u: number): number => { const f = clamp((u / length) * last, 0, last), k = Math.min(last - 1, Math.floor(f)); return v[k]! + (v[k + 1]! - v[k]!) * (f - k); };
    const lnh = near.map((h) => Math.log(Math.min(top, h)));
    const at = gaussian(run, 0.45 / dt), heights = gaussian(run.map((u) => between(lnh, u)), 0.45 / dt).map(Math.exp);

    // The line at a few widths of smoothing, an octave apart; a height takes the mix of the two around its own.
    const sigmaOf = (h: number): number => Math.min(SMOOTH_MAX_M, SMOOTH_HEIGHTS * h);
    const first = Math.max(sigmaOf(lowest), step / 2), octaves = Math.max(1, Math.ceil(Math.log2(Math.max(2, SMOOTH_MAX_M / first))));
    const widths = Array.from({ length: octaves + 1 }, (_, k) => gaussian2(p, (first * 2 ** k) / step));
    const lineAt = (u: number, h: number): P => {
      const f = clamp(Math.log2(sigmaOf(h) / first), 0, octaves), k = Math.min(octaves - 1, Math.floor(f)), g = f - k;
      const x = clamp((u / length) * last, 0, last), m = Math.min(last - 1, Math.floor(x)), e = x - m;
      const on = (w: P[]): P => [w[m]![0] + (w[m + 1]![0] - w[m]![0]) * e, w[m]![1] + (w[m + 1]![1] - w[m]![1]) * e];
      const a = on(widths[k]!), b = on(widths[k + 1]!), beyond = u - length;
      const q: P = [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g];
      if (beyond <= 0) return q;
      // Past the end: straight on, the way the line came in.
      const z = widths[octaves]!, w = headingOf(z[Math.max(0, last - Math.max(2, Math.round((2 * h) / step)))]!, z[last]!) * DEG;
      return [q[0] + beyond * Math.sin(w), q[1] + beyond * Math.cos(w)];
    };
    const eye = gaussian2(at.map((u, k) => lineAt(u, heights[k]!)), 0.25 / dt);

    // The height is over the highest ground within a second either way, smoothed.
    let unknown = 0, seen = 0;
    const under = eye.map((q) => { const g = o.ground(...out(q)); if (g === null) unknown++; else seen = g; return g ?? seen; });
    const span = Math.round(1 / dt);
    const base = gaussian(under.map((_, k) => { let m = -Infinity; for (let j = Math.max(0, k - span); j <= Math.min(n, k + span); j++) m = Math.max(m, under[j]!); return m; }), 0.5 / dt);
    const alt = eye.map((_, k) => Math.max(base[k]!, under[k]!) + heights[k]!);

    const timeOf = (u: number): number => { let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (at[m]! < u) a = m; else b = m; } return T[b]!; };
    const held = holds.map((q) => {
      const c = into(q.stop.at), g = q.stop.alt ?? o.ground(q.stop.at[0], q.stop.at[1]) ?? 0;
      return { ...q, c, g, off: undefined as number | undefined, kept: 1, t0: q.u0 <= 0 ? 0 : timeOf(q.u0), t1: q.u1 >= length ? o.seconds : timeOf(q.u1) };
    });
    // The gaze, with each stop turned to `lead` seconds sooner than usual.
    const gaze = (lead: readonly number[]) => {
      const bearing: number[] = [], pitch: number[] = [];
      for (const a of held) { a.off = undefined; a.kept = 1; }
      for (let k = 0; k <= n; k++) {
        const q = eye[k]!, h = heights[k]!, t = T[k]!;
        const ahead = sight(q, lineAt(at[k]! + Math.max(2 * step, h * Math.tan(o.pitch * DEG)), h)).heading;
        let b = ahead, v = o.pitch;
        for (const [j, a] of held.entries()) {
          const w = (a.t0 <= 0 ? 1 : smooth((t - a.t0 + SWING_IN_S + (a.t1 >= o.seconds ? ARRIVE_LEAD_S : 0) + lead[j]!) / SWING_IN_S)) * (a.t1 >= o.seconds ? 1 : smooth((a.t1 + SWING_OUT_S - t) / SWING_OUT_S));
          if (!w || a.stop.ahead) continue;
          // Once the camera is nearly over it the gaze leaves it, and does not come back to it behind. This counts from the hold on: a stop
          // passed near while the camera was still high has not been looked at yet (#73).
          if (!a.stop.pass && t >= a.t0) a.kept = Math.min(a.kept, smooth((gap(q, a.c) / h - LET_GO[1]) / (LET_GO[0] - LET_GO[1])));
          // How far aside the stop is, followed through time: one that falls behind the camera is let go of the way it was taken up, and
          // the gaze does not go on round.
          const view = sight(q, a.c), aside = turn(view.heading - ahead);
          a.off = a.off === undefined ? aside : a.off + turn(aside - a.off);
          b += (a.off - (b - ahead)) * w * a.kept;
          v += (clamp(Math.atan2(view.far, Math.max(1, alt[k]! - a.g)) / DEG, 0, 84) - v) * w * a.kept;
        }
        bearing.push(k ? bearing[k - 1]! + turn(b - bearing[k - 1]!) : b);
        pitch.push(v);
      }
      return { bearing, pitch, look: gaussian(steady(bearing, GAZE_DPS * dt), 0.35 / dt) };
    };
    // A long swing the turning cap cannot make in time is started sooner, if that brings the gaze to the stop by the start of its hold,
    // and likewise when it would still be more than HOLD_DEG off the stop half a second into the hold (#90).
    const lead = held.map(() => 0);
    let gazed = gaze(lead);
    held.forEach((a, j) => {
      if (!a.stop.pass || a.stop.ahead) return;
      const k = Math.round(a.t0 / dt);
      const late = (g: typeof gazed): boolean => {
        if (Math.abs(turn(g.bearing[k]! - g.look[k]!)) > LATE_DEG) return true;
        for (let m = Math.ceil((a.t0 + HOLD_EDGE_S) / dt); m <= Math.floor((Math.min(a.t1 - HOLD_EDGE_S, a.t0 + 1.5)) / dt); m++)
          if (Math.abs(turn(g.look[m]! - sight(eye[m]!, a.c).heading)) > HOLD_DEG) return true;
        return false;
      };
      if (!late(gazed)) return;
      for (let s = LEAD_STEP_S; s <= LEAD_MAX_S; s += LEAD_STEP_S) {
        const tried = gaze(lead.map((x, i) => (i === j ? s : x)));
        if (!late(tried)) { lead[j] = s; gazed = tried; return; }
      }
    });
    const { pitch } = gazed, tilt = gaussian(pitch, 0.35 / dt);
    // The capped turn starts early (the backward chase in `steady`), which can leave a stop gone round well before its hold ends
    // when a big turn follows it (#90). Such a stop is kept within HOLD_DEG of the gaze until HOLD_EDGE_S before
    // the hold ends; from there it turns toward where the gaze was going at up to LEAVE_DPS, easing up to that rate, and rejoins
    // the gaze it would have had. The same bound hurries a late arrival from the start of the hold; the rate cap below spreads
    // any jump. Seconds still off the stop are counted below and named.
    const look = [...gazed.look];
    for (const a of held) {
      if (!a.stop.pass || a.stop.ahead) continue;
      const k0 = Math.ceil(a.t0 / dt), k1 = Math.floor((Math.min(a.t1, o.seconds) - HOLD_EDGE_S) / dt);
      if (k1 < k0) continue;
      let left = false;
      for (let k = k0; k <= k1; k++) {
        const to = look[k]! + turn(sight(eye[k]!, a.c).heading - look[k]!), off = look[k]! - to;
        if (Math.abs(off) > HOLD_DEG) { look[k] = to + Math.sign(off) * HOLD_DEG; if (k > k1 - Math.round(HOLD_EDGE_S / dt)) left = true; }
      }
      if (!left) continue;
      const rate = Math.abs((look[k1]! - look[Math.max(0, k1 - 1)]!) / dt);
      for (let k = k1 + 1; k <= n; k++) {
        const want = gazed.look[k]!;
        const cap = (rate + (LEAVE_DPS - rate) * smooth(((k - k1) * dt) / 0.7)) * dt;
        const next = look[k - 1]! + clamp(want - look[k - 1]!, -cap, cap);
        if (Math.abs(next - gazed.look[k]!) <= 0.05 || (next - gazed.look[k]!) * (look[k - 1]! - gazed.look[k]!) < 0) { look[k] = gazed.look[k]!; break; }
        look[k] = next;
      }
    }
    // Keeping a hold can ask for a faster turn than the gaze had; no sample may turn faster than the leaving rate.
    for (let k = 1; k <= n; k++) look[k] = look[k - 1]! + clamp(look[k]! - look[k - 1]!, -LEAVE_DPS * dt, LEAVE_DPS * dt);
    const unheld = held.flatMap((a) => {
      if (!a.stop.pass || a.stop.ahead) return [];
      const k0 = Math.ceil((a.t0 + HOLD_EDGE_S) / dt), k1 = Math.floor((Math.min(a.t1, o.seconds) - HOLD_EDGE_S) / dt);
      let lost = 0;
      for (let k = k0; k <= k1; k++) if (Math.abs(turn(look[k]! - sight(eye[k]!, a.c).heading)) > HOLD_DEG + 0.01) lost += dt;
      return lost >= dt ? [{ stop: a.stop, lost }] : [];
    });
    const eyes = eye.map((q, k): PoseRow => { const [lng, lat] = out(q); return [+lng.toFixed(7), +lat.toFixed(7), +alt[k]!.toFixed(2), +((((look[k]! % 360) + 360) % 360).toFixed(3)), +clamp(tilt[k]!, 0, 84).toFixed(3)]; });

    const during = (a: typeof held[number], bad: (k: number) => boolean): boolean => { for (let k = 0; k <= n; k++) if (T[k]! >= a.t0 && T[k]! <= a.t1 && bad(k)) return true; return false; };
    const wrongSide = held.filter((a) => (a.stop.pass === "sea" || a.stop.pass === "land") && during(a, (k) => o.isSea(eyes[k]![0], eyes[k]![1]) !== (a.stop.pass === "sea")));
    const hidden = held.filter((a) => !a.stop.ahead && during(a, (k) => {
      for (let j = 1; j < 16; j++) {
        const f = j / 16, x: P = [eye[k]![0] + (a.c[0] - eye[k]![0]) * f, eye[k]![1] + (a.c[1] - eye[k]![1]) * f];
        const g = o.ground(...out(x));
        if (g !== null && g > alt[k]! + (a.g - alt[k]!) * f + 1) return true;
      }
      return false;
    }));
    let minClearance = Infinity;
    alt.forEach((z, k) => { minClearance = Math.min(minClearance, z - under[k]!); });
    return {
      step_s: dt, eyes, length, top: Math.max(...heights), flow, dropped, minClearance, unknownGround: unknown,
      stops: held.map((a) => ({ name: a.stop.name, from_s: +a.t0.toFixed(2), to_s: +a.t1.toFixed(2) })),
      wrongSide: wrongSide.map((a) => a.stop), hidden: hidden.map((a) => a.stop), unheld,
    };
  }
}
