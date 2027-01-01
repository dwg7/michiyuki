/**
 * E044: Director plan v0 (documents/director.md, Translation step 1). A plan is pure data that people (and later agents) edit: subjects
 * with their footprints, and beats, each with a purpose, a subject, a framing in screen terms, a motion and timing. The compiler turns
 * it into the shot JSON the player reads (shot-player.ts); the plan is never played directly. No DOM, no map: the ground and the sea
 * come from the caller.
 *
 * v0 compiles two motions:
 *
 * - `hold`: the camera stands still for `timing.duration_s`.
 * - `dolly`: the camera moves along its view axis from where the beat before left it to the beat's framing. The speed is planned, not
 *   written: the duration is the shortest that keeps the ground flow (speed over height) under `max_ground_flow` (default 0.5 per second,
 *   director.md's comfort limit) with the player's easeInOut, unless `timing.duration_s` asks for longer.
 *
 * Framing, in screen terms, solved into metres:
 *
 * - `fill`: how much of the frame the subject's footprint takes, the larger of its share of the width and of the height (1: it touches
 *   the frame's edges; above 1: it overflows, the camera is inside it).
 * - `pitch_deg`: degrees from straight down (default 70, framing B, E032).
 * - `from: "sea"`: the camera stands over the sea. Not bearing + 180 (director.md): every bearing is tried, each with its own distance
 *   for the fill, and kept when the ground under the camera is sea; the best is the one whose line of sight to the subject crosses the
 *   most sea, the middle of the run of bearings that tie. `from: { bearing_deg }` fixes the bearing instead.
 *
 * - `follow` (E057): along a line (`lines`) at a height and a pitch, see `PlanMotion`.
 *
 * - `eye` (E059): the camera stated by where it stands, see `PlanMotion`.
 *
 * One subject seen `from` one side keeps one bearing for the whole plan (a later beat does not swing round), and a dolly keeps the
 * bearing and pitch of the beat before it (it moves along the view axis). Diagnostics name the plan's layer they concern.
 */
import { DEFAULT_MAX_BEARING_RATE_DPS, EYE_LIMITS, FOLLOW_MAX_GRADIENT, FOLLOW_VERTICAL_ACCEL, TRACK_LIMITS } from "./limits.js";
export { DEFAULT_MAX_BEARING_RATE_DPS, EYE_LIMITS, FOLLOW_MAX_GRADIENT, FOLLOW_VERTICAL_ACCEL };
import { FOV, cameraModel, distanceForZoom, mercator, zoomForDistance, type View } from "./camera.js";
import { MAX_FLOW, timedFollow, type TimedStop } from "./timed-follow.js";
import { CUT_JUMP_M, CUT_TURN_DEG } from "./flight-log.js";
import { buildTimeline, cameraAtEye, cameraOfMapView, parseShotScript, type EyePose, type LngLat, type Shot } from "./shot-player.js";

export type PlanFrom = "sea" | { bearing_deg: number };
/**
 * How `fill` is measured: "frame", the larger of the footprint's share of the frame's width and height (E044); "width" (E046), its share
 * of the width only. Seen low and oblique, the height share grows with the footprint's depth toward the camera and hardly changes with
 * the distance (E046: a low orbit of the Oshima yard went from 805 m to 733 m for fill 2.6 to 3.4).
 */
export type FillBy = "frame" | "width";

/**
 * A subject a follow looks at on the way (hfu, 2026-12-06: along a road, a famous building seen sideways): as the camera comes within
 * `far_m` of it the gaze turns toward it, and looks straight at it within `near_m` (default 700 and 300, as the player's points of
 * interest), is held on it while it goes by, then comes back to the line. `near_m` and `far_m` are shared by the follow's landmarks: the
 * first that gives them. The follow's `swing_s` is how long the gaze takes to swing to a landmark and back (default 3 s: at 20 m/s it turns
 * by a few tens of degrees; a shorter swing turns further and faster). The point looked at is the subject's look-at point at `height_share` of its height (0: its
 * foot, 1: its top; default 0.5) when it stands (`structure`), else on the ground.
 */
export interface PlanLandmark { subject: string; near_m?: number; far_m?: number; height_share?: number }

/**
 * A sight on a timed follow (`stops`): held for `hold_s` seconds, the camera `height_m` above the ground there and still moving. `pass`
 * is the side of the subject it goes round on: `sea` (a cape, seen from off its tip), `land` (a town, with the sea behind it), or `left`
 * or `right` as flown; left out, it stays on the line, and a stop on the line or close beside it is held on the way to it, then let go of.
 * `radius_m`: how far off (default 2.8 times the height). `gaze`: `stop` (default) looks at it; `ahead` only comes down and slows there, the
 * gaze staying along the line (a station on a railway, the town a flight starts from). When the seconds do not
 * hold all the stops, those with the lowest `priority` (default 0) are dropped, among equals the last on the line, and named in a warning.
 */
export interface PlanStop { subject: string; hold_s: number; height_m: number; pass?: "sea" | "land" | "left" | "right"; radius_m?: number; priority?: number; gaze?: "stop" | "ahead" }

export interface PlanSubject {
  name: string;
  /** The subject's outline on the ground, [lng, lat] (an open ring: the last point is joined to the first). */
  footprint: Array<[number, number]>;
  /** The point the camera looks at; default the footprint's centroid. */
  look_at?: [number, number];
  /**
   * E053: the subject stands up from its ground (towers, cranes). Its height is measured in the data within `radius_m` of the look-at
   * point, or given as `top_m` (metres above sea level). A travel gazes at its middle: as it arrives there, and on the way when named in
   * `look_on_the_way`; a travel's place may be passed at a share of its height.
   */
  structure?: { radius_m: number; top_m?: number };
}

/** E046: a named point a travel passes (a strait, a gap between towers); `alt_m`, metres above sea level, is where the gaze goes when it is looked at on the way. */
export interface PlanPlace { name: string; at: [number, number]; alt_m?: number }

/**
 * E046: one point of a travel's route. `height_m`: the camera's height above sea level there (else the highest ground along the legs
 * either side plus `clearance_m`); `max_ground_flow`: a slower pace there; `round`: once round the place at `radius_m` (`sweep_deg`
 * positive clockwise), entering on the side the route comes from.
 */
export interface PlanVia { place: string; height_m?: number; /** E053: instead of `height_m`, the camera at `height_share` of the standing subject `of` (0: its foot, 1: its top). */ of?: string; height_share?: number; max_ground_flow?: number; round?: { radius_m: number; sweep_deg: number } }

/**
 * E057: a line on the ground to fly along (a waterfront, a railway, a list of places), [lng, lat] in the order flown.
 * A line may carry its own heights instead: [lng, lat, height] on every point, the height in metres above sea level.
 * A follow over such a line runs on the line's own surface (a bridge deck, a surveyed path) rather than the ground
 * model's: the surface, the envelope and the clearance are all read from the line, and the ground is not asked.
 * All of a line's points carry a height, or none do.
 */
export interface PlanLine { name: string; path: Array<[number, number] | [number, number, number]> }

/**
 * E058: the framing as a follow's gaze reaches the line's point `point` (1 is the first): its height and pitch there, either left out being
 * the beat's. Between two such points they ease from one to the other; the line's ends, when not listed, have the beat's.
 */
export interface PlanFramingAt { point: number; height_m?: number; pitch_deg?: number }

export type PlanMotion =
  | { type: "hold" }
  | { type: "dolly" }
  /** E046: round the subject, `sweep_deg` (positive: the camera moves clockwise), at the framing's height; closes in from the joint's radius when it follows a travel. */
  | { type: "orbit"; sweep_deg: number }
  /** E046: from the beat before's subject to the next beat's, through `via`, looking ahead along the way (and at `look_on_the_way` as they pass). */
  | { type: "travel"; via: PlanVia[]; look_on_the_way?: string[]; /** E053: this travel's least height over the ground (default `defaults.clearance_m`). */ clearance_m?: number }
  /** E046: rise (or sink) above the subject to the framing's `height_m`. */
  | { type: "crane" }
  /**
   * E057 (proposed): along `line`, from a cut to a cut, at the framing's `height_m` and `pitch_deg`: the gaze runs the whole line, the
   * camera behind it on the same line. `speed_mps`: a ceiling on the speed (else the ground-flow limit alone). `smooth_m`: the width
   * in metres of the smoothing the compiler lays on the line (and on the framing's leads and heights along it); a mapped centre line
   * has a kink at every vertex, and a wider smoothing cuts its corners further and turns the camera more gently (default
   * `FOLLOW_SMOOTH_M`, 200: what every follow has had).
   * With `stops` it is a timed follow: it takes the beat's `timing.duration_s`, low and slow at the stops and high and fast between them
   * (timed-follow.ts); `framing.height_m` is its height between them, raised when the time asks for it. It becomes a `poses` shot.
   */
  | { type: "follow"; line: string; speed_mps?: number; framing_at?: PlanFramingAt[]; landmarks?: PlanLandmark[]; swing_s?: number; smooth_m?: number; stops?: PlanStop[] }
  /**
   * E059 (proposed): the camera standing at `at`, looking toward `bearing_deg` at the framing's `pitch_deg`, `height_m` above the ground
   * there (the framing's) or at `alt_m` above sea level (a roof, which the ground does not hold). After another `eye` beat the camera
   * flies there from it (`speed_mps`, default 10; `rise_m` lifts the way, see `EyeShot`), its seconds planned; else it cuts there and
   * stands for `timing.duration_s`, as it does when the place and view are those it has.
   */
  | { type: "eye"; at: [number, number]; bearing_deg: number; alt_m?: number; speed_mps?: number; rise_m?: number };

export interface PlanBeat {
  /** Why the beat is there, in words (copied to the shot's `intent`). */
  purpose: string;
  /** A line of text the host shows while the beat plays (copied to the `caption` of each of the beat's shots): the place being shown. */
  caption?: string;
  /** The subject (a travel's is the route's name: it goes from the beat before's subject to the next beat's). */
  subject: string;
  /**
   * `height_m` (E046): the camera's height above the subject's ground (orbit, crane); a follow's (E057): above the highest ground from
   * under the camera to where it looks. A travel has no framing.
   */
  framing?: { fill?: number; fill_by?: FillBy; pitch_deg?: number; from?: PlanFrom; height_m?: number };
  motion: PlanMotion;
  /** E053: `pace` scales the beat's planned speed (1: as planned; 0.7: slower): an orbit's turn rate, a travel's, dolly's and crane's ground flow; a hold lasts 1/pace as long. */
  timing?: { duration_s?: number; pace?: number; /** E067: the joint with the beat before is smooth over this many seconds (the shot's `join_s`). */ join_s?: number };
}

export interface DirectorPlan {
  title: string;
  intent?: string;
  subjects: Record<string, PlanSubject>;
  places?: Record<string, PlanPlace>;
  lines?: Record<string, PlanLine>;
  /**
   * `clearance_m` (E046): a travel's least height over the ground (default 100); `max_bearing_rate_dps` (E046): an orbit's turn rate
   * (default 3 degrees per second, a slow look; director.md's comfort limit is 15).
   */
  defaults?: { pitch_deg?: number; from?: PlanFrom; max_ground_flow?: number; clearance_m?: number; max_bearing_rate_dps?: number };
  beats: PlanBeat[];
}

export interface CompileContext {
  width: number;
  height: number;
  /** Vertical field of view the plan is framed for, degrees (default: MapLibre's, 36.87). */
  fov_deg?: number | undefined;
  /** Ground height (metres above sea level) at a point, where known. */
  ground: (lng: number, lat: number) => number | null;
  isSea: (lng: number, lat: number) => boolean;
  /** E053: the top of the data (metres above sea level) within `radius_m` of a point, where the tiles are at hand. */
  top?: (lng: number, lat: number, radius_m: number) => number | null;
}

export type PlanLayer = "plan" | "subject" | "framing" | "motion" | "timing";
export interface PlanDiagnostic { severity: "error" | "warning"; layer: PlanLayer; beat: number | null; message: string }

/** What a beat compiled to, in real values (director.md: show what changed in real values after each recompile). */
export interface BeatReport {
  beat: number;
  motion: PlanMotion["type"];
  look_at: [number, number];
  bearing: number;
  pitch: number;
  /** Camera to look-at point, metres, at the beat's end. */
  range_m: number;
  /** Camera height above the look-at point, metres, at the beat's end. */
  height_m: number;
  /** The ground point under the camera at the beat's end. */
  camera_at: [number, number];
  camera_over_sea: boolean;
  /** Share of the line of sight's ground, camera to subject, that is sea. */
  sea_share: number;
  fill: number | null;
  /** Seconds; for an orbit and a travel the planned flight's (E031), filled in by the caller from the parsed shot (null until then). */
  duration_s: number | null;
  /** E046: the path's length (orbit, travel, follow), metres. */
  length_m?: number;
  /** E046: a travel's (E057: a follow's) lowest planned camera height over the ground at its points, metres. */
  min_clearance_m?: number;
  /** E058: a follow's framing at the points of its line that give one (and at its ends): where the gaze is, how high, how steep, how far ahead. */
  framed?: Array<{ point: number; height_m: number; pitch_deg: number; lead_m: number }>;
  /** E053: the standing subjects a travel gazes at or passes by, with the heights used (metres above sea level). */
  structures?: Array<{ name: string; foot_m: number; top_m: number }>;
  /** A follow with `stops`: the seconds of the beat each stop kept is held, and the greatest height above the ground, metres. */
  stops?: Array<{ name: string; from_s: number; to_s: number }>;
  top_m?: number;
  /** E046: the sweep an orbit flies (the plan's, adjusted to end facing the way out when a travel follows). */
  sweep_deg?: number;
}

export interface CompileResult { shots: Shot[]; reports: BeatReport[]; diagnostics: PlanDiagnostic[] }

export const DEFAULT_PITCH_DEG = 70;
export const DEFAULT_MAX_GROUND_FLOW = 0.5;
/** Bearings tried for `from: "sea"`, degrees apart. */
export const SEA_BEARING_STEP_DEG = 5;
/** The steepest d'/d of a log-distance dolly with easeInOut is this many times its mean (the cubic's slope at its middle). */
const EASE_IN_OUT_PEAK = 3;
const DEG = Math.PI / 180;
const EARTH_RADIUS_M = 6378137;

/** Metres east and north of `o` (the player's local frame, a sphere of radius 6378137). */
function local(o: LngLat, p: readonly [number, number] | readonly [number, number, number]): [number, number] {
  return [(p[0] - o.lng) * DEG * EARTH_RADIUS_M * Math.cos(o.lat * DEG), (p[1] - o.lat) * DEG * EARTH_RADIUS_M];
}
function unlocal(o: LngLat, e: number, n: number): [number, number] {
  return [o.lng + e / (DEG * EARTH_RADIUS_M * Math.cos(o.lat * DEG)), o.lat + n / (DEG * EARTH_RADIUS_M)];
}

/**
 * The geodesic distance between two points, metres on the same sphere as the local frame. A follow's framing keys and its
 * sampling share this one measure: a key at distance d sits at the point whose geodesic arc length from the line's start is d,
 * and the sampler walks the line by that same arc length. (Before, keys were placed by summing each leg in its own local
 * frame while the line was sampled in its first point's frame; over a 930 km line spanning 7 degrees of latitude the two
 * disagreed by about 6.7 km at the far end, which put a landing key past the runway.)
 */
function geodesicM(a: readonly [number, number] | readonly [number, number, number], b: readonly [number, number] | readonly [number, number, number]): number {
  const lat1 = a[1] * DEG, lat2 = b[1] * DEG;
  const dLat = lat2 - lat1, dLng = (b[0] - a[0]) * DEG;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** The point a share `f` of the geodesic way from `a` to `b` (spherical interpolation). */
function geodesicPoint(a: readonly [number, number], b: readonly [number, number], f: number): [number, number] {
  if (f <= 0) return [a[0], a[1]];
  if (f >= 1) return [b[0], b[1]];
  const lat1 = a[1] * DEG, lat2 = b[1] * DEG, dLng = (b[0] - a[0]) * DEG;
  const d = geodesicM(a, b) / EARTH_RADIUS_M;
  if (d < 1e-12) return [a[0], a[1]];
  const s = Math.sin(d), wa = Math.sin((1 - f) * d) / s, wb = Math.sin(f * d) / s;
  const x = wa * Math.cos(lat1) + wb * Math.cos(lat2) * Math.cos(dLng);
  const y = wb * Math.cos(lat2) * Math.sin(dLng);
  const z = wa * Math.sin(lat1) + wb * Math.sin(lat2);
  return [a[0] + Math.atan2(y, x) / DEG, Math.atan2(z, Math.hypot(x, y)) / DEG];
}

/** The area centroid of a ring. */
export function centroid(ring: ReadonlyArray<[number, number]>): [number, number] {
  const o = { lng: ring[0]![0], lat: ring[0]![1] };
  const p = ring.map((q) => local(o, q));
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i]!, [x1, y1] = p[(i + 1) % p.length]!;
    const k = x0 * y1 - x1 * y0;
    a += k; cx += (x0 + x1) * k; cy += (y0 + y1) * k;
  }
  if (Math.abs(a) < 1e-9) return [ring.reduce((s, q) => s + q[0], 0) / ring.length, ring.reduce((s, q) => s + q[1], 0) / ring.length];
  return unlocal(o, cx / (3 * a), cy / (3 * a));
}

/** The ring with points every `step` metres along its edges. */
function densify(ring: ReadonlyArray<[number, number]>, step = 20): Array<[number, number]> {
  const o = { lng: ring[0]![0], lat: ring[0]![1] };
  const out: Array<[number, number]> = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    const [ax, ay] = local(o, a), [bx, by] = local(o, b);
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k < n; k++) out.push(unlocal(o, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n));
  }
  return out;
}

/** A looked-at stop of a timed follow is expected in the frame for its hold, or this long if it is held longer. */
const SEEN_S = 4;
/** In the frame: this far to each side, up and down, as parts of half the frame (the edges are -1 and 1). */
const SEEN_ACROSS = 0.75, SEEN_DOWN = -0.76, SEEN_UP = 0.6;

/** The most poses on end in which a point `alt` metres up is in the frame. `tanV`: the tangent of half the vertical field of view. */
function posesInFrame(eyes: ReadonlyArray<readonly number[]>, at: readonly [number, number], alt: number, tanV: number, aspect: number): number {
  const m = 40075016.68557849 / 360, rad = Math.PI / 180;
  let most = 0, run = 0;
  for (const e of eyes) {
    const dx = (at[0] - e[0]!) * m * Math.cos(e[1]! * rad), dy = (at[1] - e[1]!) * m, b = e[3]! * rad, q = e[4]! * rad, up = alt - e[2]!;
    const forward = dx * Math.sin(b) + dy * Math.cos(b), z = forward * Math.sin(q) - up * Math.cos(q);
    const x = (dx * Math.cos(b) - dy * Math.sin(b)) / (z * tanV * aspect), y = (forward * Math.cos(q) + up * Math.sin(q)) / (z * tanV);
    run = z > 0 && Math.abs(x) <= SEEN_ACROSS && y >= SEEN_DOWN && y <= SEEN_UP ? run + 1 : 0;
    most = Math.max(most, run);
  }
  return most;
}

/** How much of the frame the footprint takes (the larger share of width and height) for a view; Infinity when a point is behind the camera. */
export function fillOf(view: View, ring: ReadonlyArray<[number, number]>, by: FillBy = "frame"): number {
  const c = cameraModel(view);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [lng, lat] of ring) {
    const [X, Y] = mercator(lng, lat);
    const rel = [(X - c.mx) * c.K - c.position[0], -(Y - c.my) * c.K - c.position[1], view.centreZ - c.position[2]] as const;
    const depth = rel[0] * c.f[0] + rel[1] * c.f[1] + rel[2] * c.f[2];
    if (depth <= 1) return Infinity;
    const sx = ((rel[0] * c.right[0] + rel[1] * c.right[1] + rel[2] * c.right[2]) / depth) * c.pxPerUnit;
    const sy = ((rel[0] * c.up[0] + rel[1] * c.up[1] + rel[2] * c.up[2]) / depth) * c.pxPerUnit;
    x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
  }
  return by === "width" ? (x1 - x0) / view.width : Math.max((x1 - x0) / view.width, (y1 - y0) / view.height);
}

/** The distance (metres, camera to look-at point) that gives the footprint `fill` of the frame. */
export function distanceForFill(look: LngLat, centreZ: number, bearing: number, pitch: number, ring: ReadonlyArray<[number, number]>, fill: number, width: number, height: number, by: FillBy = "frame", fovDeg?: number): number {
  const view = (zoom: number): View => ({ lng: look.lng, lat: look.lat, zoom, bearing, pitch, width, height, centreZ, fov_deg: fovDeg });
  // Fill grows with zoom; bisect the zoom between a far view and a near one.
  let lo = 6, hi = 22;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (fillOf(view(mid), ring, by) < fill) lo = mid; else hi = mid;
  }
  return distanceForZoom((lo + hi) / 2, height, look.lat, fovDeg);
}

interface Placement { bearing: number; pitch: number; distance: number; cameraAt: [number, number]; overSea: boolean; seaShare: number }

function place(look: LngLat, centreZ: number, bearing: number, pitch: number, ring: ReadonlyArray<[number, number]>, fill: number, ctx: CompileContext): Placement {
  const distance = distanceForFill(look, centreZ, bearing, pitch, ring, fill, ctx.width, ctx.height, "frame", ctx.fov_deg);
  const r = distance * Math.sin(pitch * DEG);
  const cameraAt = unlocal(look, -Math.sin(bearing * DEG) * r, -Math.cos(bearing * DEG) * r);
  // The line of sight's ground from the camera to the subject's edge (the nearest footprint point along the bearing is not needed:
  // the half of the line nearer the camera is what the near frame shows).
  let sea = 0;
  const n = 24;
  for (let i = 0; i < n; i++) {
    const k = 1 - (i + 0.5) / n / 2; // from the camera to halfway
    const p = unlocal(look, -Math.sin(bearing * DEG) * r * k, -Math.cos(bearing * DEG) * r * k);
    if (ctx.isSea(p[0], p[1])) sea++;
  }
  return { bearing, pitch, distance, cameraAt, overSea: ctx.isSea(cameraAt[0], cameraAt[1]), seaShare: sea / n };
}

/** `from: "sea"`: every bearing, kept when the camera stands over the sea; the best sea share, the middle of the longest run of ties. */
function seaBearing(look: LngLat, centreZ: number, pitch: number, ring: ReadonlyArray<[number, number]>, fill: number, ctx: CompileContext): Placement | null {
  const tried: Placement[] = [];
  for (let b = 0; b < 360; b += SEA_BEARING_STEP_DEG) tried.push(place(look, centreZ, b, pitch, ring, fill, ctx));
  const ok = tried.filter((p) => p.overSea);
  if (!ok.length) return null;
  const best = Math.max(...ok.map((p) => p.seaShare));
  const good = tried.map((p) => p.overSea && p.seaShare >= best - 0.05);
  // Longest circular run of good bearings.
  let bestStart = -1, bestLen = 0;
  const n = tried.length;
  for (let s = 0; s < n; s++) {
    if (!good[s] || good[(s - 1 + n) % n]) continue;
    let len = 0;
    while (len < n && good[(s + len) % n]) len++;
    if (len > bestLen) { bestLen = len; bestStart = s; }
  }
  if (bestStart < 0) return tried.find((p, i) => good[i]) ?? null; // every bearing good
  return tried[(bestStart + Math.floor((bestLen - 1) / 2)) % n]!;
}

/**
 * The shortest dolly duration (seconds, to 0.1 s) between two distances at a pitch that keeps the ground flow (the camera's speed over its
 * height above the look-at point, director.md's comfort limit) under `maxGroundFlow` per second. Along the view axis the speed over the
 * distance is d'/d, which with log interpolation and easeInOut peaks at 3 |ln(d1/d0)| / T; the height is d cos(pitch).
 */
export function dollyDuration(d0: number, d1: number, maxGroundFlow: number, pitchDeg: number): number {
  return Math.ceil(((EASE_IN_OUT_PEAK * Math.abs(Math.log(d1 / d0))) / (maxGroundFlow * Math.cos(pitchDeg * DEG))) * 10) / 10;
}

/** The bearing (degrees clockwise from north) from a toward b, in a's local frame. */
function bearingTo(a: readonly [number, number] | readonly [number, number, number], b: readonly [number, number] | readonly [number, number, number]): number {
  const [e, n] = local({ lng: a[0], lat: a[1] }, b);
  return ((Math.atan2(e, n) / DEG) % 360 + 360) % 360;
}
function distanceTo(a: readonly [number, number] | readonly [number, number, number], b: readonly [number, number] | readonly [number, number, number]): number {
  const [e, n] = local({ lng: a[0], lat: a[1] }, b);
  return Math.hypot(e, n);
}
/** The point `d` metres from `p` toward `bearing`. */
function toward(p: [number, number], bearing: number, d: number): [number, number] {
  const q = unlocal({ lng: p[0], lat: p[1] }, Math.sin(bearing * DEG) * d, Math.cos(bearing * DEG) * d);
  return [+q[0].toFixed(6), +q[1].toFixed(6)];
}
/** The footprint's fill for a camera `r` metres out (horizontally) and `h` metres up from the look-at point, looking toward `bearing`. */
function fillAt(look: LngLat, centreZ: number, bearing: number, r: number, h: number, ring: ReadonlyArray<[number, number]>, ctx: CompileContext, by: FillBy = "frame"): number {
  const distance = Math.hypot(r, h), pitch = Math.atan2(r, h) / DEG;
  return fillOf({ lng: look.lng, lat: look.lat, zoom: zoomForDistance(distance, ctx.height, look.lat, ctx.fov_deg), bearing, pitch, width: ctx.width, height: ctx.height, centreZ, fov_deg: ctx.fov_deg }, ring, by);
}
/** E046: the horizontal stand-off that gives `fill` at a fixed camera height `h` (fill shrinks as the camera backs off). */
export function radiusForFillAtHeight(look: LngLat, centreZ: number, bearing: number, h: number, ring: ReadonlyArray<[number, number]>, fill: number, ctx: CompileContext, by: FillBy = "frame"): number {
  let lo = Math.log(5), hi = Math.log(50000);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (fillAt(look, centreZ, bearing, Math.exp(mid), h, ring, ctx, by) > fill) lo = mid; else hi = mid;
  }
  return Math.exp((lo + hi) / 2);
}
/** Whether the camera `r` metres from the look-at point, opposite `bearing`, is over the sea, and the sea share of its line of sight's near half. */
function sightOf(look: LngLat, bearing: number, r: number, ctx: CompileContext): { cameraAt: [number, number]; overSea: boolean; seaShare: number } {
  const cameraAt = unlocal(look, -Math.sin(bearing * DEG) * r, -Math.cos(bearing * DEG) * r);
  let sea = 0;
  const n = 24;
  for (let i = 0; i < n; i++) {
    const k = 1 - (i + 0.5) / n / 2;
    const p = unlocal(look, -Math.sin(bearing * DEG) * r * k, -Math.cos(bearing * DEG) * r * k);
    if (ctx.isSea(p[0], p[1])) sea++;
  }
  return { cameraAt, overSea: ctx.isSea(cameraAt[0], cameraAt[1]), seaShare: sea / n };
}

/** E046: an orbit's geometry, solved before the beats around it (a travel needs the orbits at both its ends). */
interface OrbitFrame {
  look: LngLat; centreZ: number;
  /** Camera height above the look-at point's ground. */
  h: number;
  /** Horizontal stand-off at the start and the end. */
  r0: number; r1: number;
  /** View bearings (MapLibre's: the direction the camera looks) at the start and the end. */
  start: number; end: number;
  /** The sweep flown (the plan's, adjusted to end facing the way out when a travel follows). */
  sweep: number;
}

/** The highest ground on the line from a to b, sampled every `step` metres (unknown ground counts as 0). */
function highestGround(a: [number, number], b: [number, number], ctx: CompileContext, step = 50): number {
  const o = { lng: a[0], lat: a[1] };
  const [e, n] = local(o, b);
  const k = Math.max(1, Math.ceil(Math.hypot(e, n) / step));
  let top = -Infinity;
  for (let i = 0; i <= k; i++) {
    const p = unlocal(o, (e * i) / k, (n * i) / k);
    top = Math.max(top, ctx.ground(p[0], p[1]) ?? 0);
  }
  return top;
}

const round1 = (x: number): number => Math.round(x * 10) / 10;
/** E046: an orbit's path points, degrees apart. */
const ORBIT_STEP_DEG = 5;
/** E046: a travel's final straight leg into the next orbit's start, metres (the hand-made shipyards tour's). */
const ARRIVAL_LEG_M = 500;
/** E046: a round (a full turn on a travel), path points degrees apart. */
const ROUND_STEP_DEG = 35;
export const DEFAULT_CLEARANCE_M = 100;
/** E053: a travel's gaze turns to a standing subject from `STRUCTURE_FAR` times its height away and rests on it within `STRUCTURE_NEAR` times. */
export const STRUCTURE_FAR = 12;
export const STRUCTURE_NEAR = 6;

/**
 * E059: the shortest seconds (to 0.1) for an eye to go from `a` to `b` with the player's easeInOut (its rate peaks at 3 times the mean,
 * its acceleration at 12 per second squared of the whole way) within the limits at `pace`; 0 when it does not move or turn.
 */
export function eyeDuration(a: EyePose, b: EyePose, rise: number, speed: number, pace: number): number {
  const way = Math.hypot(distanceTo([a.lng, a.lat], [b.lng, b.lat]), Math.abs(b.alt - a.alt) + 2 * rise);
  const turn = Math.abs(((((b.bearing - a.bearing) % 360) + 540) % 360) - 180), tilt = Math.abs(b.pitch - a.pitch);
  const t = Math.max(
    (EASE_IN_OUT_PEAK * way) / (speed * pace), Math.sqrt((12 * way) / (EYE_LIMITS.accel_mps2 * pace * pace)),
    (EASE_IN_OUT_PEAK * turn) / (EYE_LIMITS.bearing_dps * pace), (EASE_IN_OUT_PEAK * tilt) / (EYE_LIMITS.pitch_dps * pace),
  );
  return Math.ceil(t * 10 - 1e-9) / 10;
}

/** E057: a follow's path points, metres apart. */
export const FOLLOW_STEP_M = 5;
/** E057: the half width of a follow's height envelope, metres; also the default width of the box means that smooth its line and heights (a follow's `smooth_m` overrides that width). */
export const FOLLOW_SMOOTH_M = 200;
/** E058: how far a follow's camera may move per metre the gaze moves while its framing changes (1: the lead holds). */
export const FOLLOW_CAMERA_ADVANCE: readonly [number, number] = [0.3, 1.7];

/** E058: a framing key: metres along the line from its start, the camera's height and pitch there, the line's point. */
interface FollowKey { a: number; h: number; p: number; point: number }
/** The framing at `a` metres along the line: eased between the keys either side (smoothstep), the ends' beyond them. */
function framingAlong(keys: readonly FollowKey[], a: number): { h: number; p: number; lead: number; after: number } {
  let i = 1;
  while (i < keys.length - 1 && keys[i]!.a < a) i++;
  const k0 = keys[i - 1]!, k1 = keys[i]!;
  const u = k1.a > k0.a ? Math.min(1, Math.max(0, (a - k0.a) / (k1.a - k0.a))) : 1, e = u * u * (3 - 2 * u);
  const h = k0.h + (k1.h - k0.h) * e, p = k0.p + (k1.p - k0.p) * e;
  return { h, p, lead: h * Math.tan(p * DEG), after: i };
}

/** A join written by the compiler: its fewest seconds, and how fast it may turn the pitch, degrees a second. */
const MIN_JOIN_S = 2, JOIN_PITCH_DPS = 1;

/**
 * E057: a line made ready to fly. Run back before its start by the first lead (so the gaze starts there), sampled every
 * `FOLLOW_STEP_M` of geodesic arc length — the measure its framing keys are placed in — and the samples, in metres around
 * the first point, smoothed twice by a box mean of `smoothM` (corners cut by some tens of metres;
 * the ends, mirrored through their points, stay). Corners rounded into a few straight pieces, as the player's `round_m` does, gave the
 * camera a kink at each. E058: the framing is given along the line as the gaze meets it, so each sample's lead and height are those of the
 * gaze it looks to. The camera's height at each sample: the highest ground from there to its gaze (and `FOLLOW_SMOOTH_M` either way),
 * climbing and sinking no steeper than `FOLLOW_MAX_GRADIENT`, then smoothed likewise, plus the framing's height; smoothing a height raised
 * over that window leaves it no lower than the ground under the line of sight needs.
 */
function followPath(line: ReadonlyArray<readonly [number, number] | readonly [number, number, number]>, keys: readonly FollowKey[], ctx: CompileContext, smoothM: number = FOLLOW_SMOOTH_M): { at: Array<[number, number]>; camera: number[]; clearance: number[]; leads: number[]; drops: number[]; length: number; error?: string } {
  const o = { lng: line[0]![0], lat: line[0]![1] };
  /** The line's own heights, when it carries them (the caller has checked: all of its points, or none). */
  const carried = line.every((p) => p.length === 3);
  const kept: Array<{ at: [number, number]; h: number }> = [];
  for (const p of line) {
    if (kept.length && geodesicM(kept[kept.length - 1]!.at, p) <= 0.5) continue;
    kept.push({ at: [p[0], p[1]], h: p.length === 3 ? p[2]! : 0 });
  }
  const back = framingAlong(keys, 0).lead;
  // Run back before the start by the first lead, along the first leg's own direction.
  const [a, b] = [kept[0]!.at, kept[1]!.at];
  const [ae, an] = local(o, a), [be, bn] = local(o, b), d = Math.hypot(be - ae, bn - an);
  const pts: Array<[number, number]> = [unlocal(o, ae - ((be - ae) / d) * back, an - ((bn - an) / d) * back), ...kept.map((p) => p.at)];
  const lineH = [kept[0]!.h, ...kept.map((p) => p.h)];
  // Sample by geodesic arc length, the measure the framing keys are placed in (see geodesicM).
  const arc = [0];
  for (let i = 1; i < pts.length; i++) arc.push(arc[i - 1]! + geodesicM(pts[i - 1]!, pts[i]!));
  const total = arc[arc.length - 1]!;
  const n = Math.max(2, Math.ceil(total / FOLLOW_STEP_M) + 1), ds = total / (n - 1);
  let j = 1;
  const sampled: Array<[number, number]> = [], sampledH: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = i * ds;
    while (j < arc.length - 1 && arc[j]! < s) j++;
    const f = arc[j]! > arc[j - 1]! ? Math.min(1, (s - arc[j - 1]!) / (arc[j]! - arc[j - 1]!)) : 0;
    sampled.push(local(o, geodesicPoint(pts[j - 1]!, pts[j]!, f)));
    sampledH.push(lineH[j - 1]! + (lineH[j]! - lineH[j - 1]!) * f);
  }
  const w = carried ? 0 : Math.ceil(FOLLOW_SMOOTH_M / ds), half = Math.floor(Math.ceil(smoothM / ds) / 2);
  /** A box mean over ±`half` samples, the values mirrored through each end (a straight run stays what it is, the ends stay). */
  const mean = (v: number[]): number[] => {
    const at = (k: number): number => (k < 0 ? 2 * v[0]! - v[Math.min(n - 1, -k)]! : k > n - 1 ? 2 * v[n - 1]! - v[Math.max(0, 2 * (n - 1) - k)]! : v[k]!);
    return v.map((_, i) => {
      let sum = 0;
      for (let k = i - half; k <= i + half; k++) sum += at(k);
      return sum / (2 * half + 1);
    });
  };
  const x = mean(mean(sampled.map((p) => p[0]))), y = mean(mean(sampled.map((p) => p[1])));
  const at = x.map((e, i): [number, number] => { const [lng, lat] = unlocal(o, e, y[i]!); return [+lng.toFixed(7), +lat.toFixed(7)]; });
  // The smoothed path's arc lengths, in the same geodesic measure as the keys and the sampling.
  const arcS = [0];
  for (let i = 1; i < n; i++) arcS.push(arcS[i - 1]! + geodesicM(at[i - 1]!, at[i]!));
  const length = arcS[n - 1]!;
  // Each gaze sample from the line's start on, and where along the path the camera's base is for it.
  const gaze: Array<{ s: number; lead: number; h: number }> = [];
  let error: string | undefined;
  for (let i = 0; i < n; i++) {
    const along = i * ds - back;
    if (along < -ds) continue;
    const f = framingAlong(keys, along);
    const s = arcS[i]! - f.lead, before = gaze[gaze.length - 1];
    if (before && along > 0 && !error) {
      const advance = (s - before.s) / (arcS[i]! - (before.s + before.lead));
      if (advance < FOLLOW_CAMERA_ADVANCE[0] || advance > FOLLOW_CAMERA_ADVANCE[1]) error = `the framing changes too fast between points ${keys[f.after - 1]!.point} and ${keys[f.after]!.point} (the look-ahead goes from ${Math.round(keys[f.after - 1]!.h * Math.tan(keys[f.after - 1]!.p * DEG))} to ${Math.round(keys[f.after]!.h * Math.tan(keys[f.after]!.p * DEG))} m over ${Math.round(keys[f.after]!.a - keys[f.after - 1]!.a)} m of line)`;
    }
    gaze.push({ s, lead: f.lead, h: f.h });
  }
  // The same, at the camera's samples.
  let g = 1;
  const eased = arcS.map((s) => {
    while (g < gaze.length - 1 && gaze[g]!.s < s) g++;
    const p = gaze[g - 1]!, q = gaze[g]!;
    const f = q.s > p.s ? Math.min(1, Math.max(0, (s - p.s) / (q.s - p.s))) : 1;
    return { lead: p.lead + (q.lead - p.lead) * f, h: p.h + (q.h - p.h) * f };
  });
  // Smoothed as the line is: easing to rest at each key and off again, over short pieces of line, bent the camera's path sharply there.
  const leads = mean(mean(eased.map((v) => v.lead))), drops = mean(mean(eased.map((v) => v.h)));
  const here = leads.map((lead, i) => ({ lead, h: drops[i]! }));
  // A line that carries its heights is its own ground: smoothed as the line is, and the envelope below runs only
  // from the camera to its gaze (w is 0), since the surface is known at the line itself and the wide window that
  // guards against unknown ground beside the line would lift the camera toward the highest deck within it.
  const ground = carried ? mean(mean(sampledH)) : at.map((p) => ctx.ground(p[0], p[1]) ?? 0);
  let seen = 0;
  const top = ground.map((_, i) => {
    while (seen < n - 1 && arcS[seen]! < arcS[i]! + here[i]!.lead) seen++;
    let t = -Infinity;
    for (let k = Math.max(0, i - w); k <= Math.min(n - 1, seen + w); k++) t = Math.max(t, ground[k]!);
    return t;
  });
  for (let i = 1; i < n; i++) top[i] = Math.max(top[i]!, top[i - 1]! - FOLLOW_MAX_GRADIENT * ds);
  for (let i = n - 2; i >= 0; i--) top[i] = Math.max(top[i]!, top[i + 1]! - FOLLOW_MAX_GRADIENT * ds);
  const camera = mean(mean(top)).map((c, i) => c + here[i]!.h);
  return { at, camera, clearance: camera.map((c, i) => c - ground[i]!), leads: here.map((v) => v.lead), drops: here.map((v) => v.h), length, ...(error ? { error } : {}) };
}

export function compilePlan(plan: DirectorPlan, ctx: CompileContext): CompileResult {
  const diagnostics: PlanDiagnostic[] = [];
  const shots: Shot[] = [];
  const reports: BeatReport[] = [];
  const maxGroundFlow = plan.defaults?.max_ground_flow ?? DEFAULT_MAX_GROUND_FLOW;
  const clearance = plan.defaults?.clearance_m ?? DEFAULT_CLEARANCE_M;
  const bearingRate = plan.defaults?.max_bearing_rate_dps ?? DEFAULT_MAX_BEARING_RATE_DPS;
  const bearings = new Map<string, number>(); // subject + side -> bearing
  const err = (layer: PlanLayer, beat: number | null, message: string): void => { diagnostics.push({ severity: "error", layer, beat, message }); };
  const warn = (layer: PlanLayer, beat: number | null, message: string): void => { diagnostics.push({ severity: "warning", layer, beat, message }); };
  const lookOf = (subject: PlanSubject): LngLat => {
    const [lng, lat] = subject.look_at ?? centroid(subject.footprint);
    return { lng: +lng.toFixed(6), lat: +lat.toFixed(6) };
  };
  const placeAt = (name: string): PlanPlace | undefined => plan.places?.[name];
  /** E053: a standing subject's foot (its ground) and top; null (with an error) when it is none or its height cannot be had. */
  type Standing = { name: string; look: LngLat; foot: number; top: number };
  const standing = (name: string, beat: number): Standing | null => {
    const s = plan.subjects[name];
    if (!s?.structure) { err("subject", beat, `"${name}" is not a standing subject (it needs structure)`); return null; }
    const look = lookOf(s);
    const foot = ctx.ground(look.lng, look.lat) ?? 0;
    const top = s.structure.top_m ?? ctx.top?.(look.lng, look.lat, s.structure.radius_m) ?? null;
    if (top === null) { err("subject", beat, `the height of "${name}" is not known: compile with the tiles (--tiles) or give structure.top_m`); return null; }
    if (top <= foot) { err("subject", beat, `"${name}" does not stand above its ground (top ${Math.round(top)} m, ground ${Math.round(foot)} m)`); return null; }
    return { name, look, foot, top };
  };

  // Where the beat before left the camera (null after a travel: the orbit after it starts where the travel ends).
  type Prev = { subject: string; look: LngLat; bearing: number; pitch: number; distance: number; r: number; h: number };
  let prev: Prev | null = null;
  // Orbits are solved on demand: a travel joins the orbit before it to the orbit after it, and needs both.
  const frames = new Map<number, OrbitFrame | null>();
  /** E059: the eye the beat before left, when it was an `eye` beat. */
  let eye: EyePose | null = null;
  const frameOf = (i: number): OrbitFrame | null => {
    if (frames.has(i)) return frames.get(i)!;
    frames.set(i, null); // no cycles
    const beat = plan.beats[i];
    const subject = beat ? plan.subjects[beat.subject] : undefined;
    if (!beat || beat.motion.type !== "orbit" || !subject || subject.footprint.length < 3) return null;
    const ring = densify(subject.footprint);
    const look = lookOf(subject);
    const centreZ = ctx.ground(look.lng, look.lat) ?? 0;
    const next = plan.beats[i + 1], prevBeat = plan.beats[i - 1];
    const firstVia = next?.motion.type === "travel" ? placeAt(next.motion.via[0]?.place ?? "") : undefined;
    // E046: when a travel follows, the sweep changes by the least angle (under 180 degrees) that ends the orbit looking out along the
    // travel's first leg: a corner there was rounded off and moved the travel's first look-at 14 m off the subject (a 2 degree jump).
    const sweepFrom = (start: number): number => {
      const asked = (beat.motion as { sweep_deg: number }).sweep_deg;
      if (!firstVia) return asked;
      const exit = bearingTo([look.lng, look.lat], firstVia.at);
      return asked + (((((exit - (start + asked)) % 360) + 540) % 360) - 180);
    };
    // E046: an orbit that continues a hold, dolly or crane on the same subject starts where it left the camera (its bearing, height and
    // stand-off) and, without a fill, keeps that stand-off.
    const here = prev as Prev | null;
    if (prevBeat && prevBeat.motion.type !== "travel" && prevBeat.motion.type !== "orbit" && here && here.subject === beat.subject) {
      const fillGiven = beat.framing?.fill;
      const start = ((here.bearing % 360) + 360) % 360, sweep = sweepFrom(start), end = (((start + sweep) % 360) + 360) % 360;
      const r1 = fillGiven !== undefined && fillGiven > 0 ? radiusForFillAtHeight(look, centreZ, end, here.h, ring, fillGiven, ctx, beat.framing?.fill_by ?? "frame") : here.r;
      const f: OrbitFrame = { look, centreZ, h: Math.round(here.h), r0: Math.round(here.r), r1: Math.round(r1), start, end, sweep };
      frames.set(i, f);
      return f;
    }
    const sweep0 = beat.motion.sweep_deg;
    const fill = beat.framing?.fill;
    if (!(fill !== undefined && fill > 0)) { err("framing", i, "an orbit needs framing.fill"); return null; }
    const fillBy: FillBy = beat.framing?.fill_by ?? "frame";
    // The view bearing at the start: an explicit side; else ending looking out along the way the next travel leaves; else over the sea.
    const from = beat.framing?.from;
    const pitch0 = beat.framing?.pitch_deg ?? plan.defaults?.pitch_deg ?? DEFAULT_PITCH_DEG;
    // E046: after a travel, the orbit starts on the side the travel arrives from (the camera looking from its last place toward the
    // subject); starting on the side facing the way out made the travel overshoot and turn back (48 degrees per second at the tower).
    const arrivingFrom = prevBeat?.motion.type === "travel" ? placeAt(prevBeat.motion.via[prevBeat.motion.via.length - 1]?.place ?? "") : undefined;
    let start: number;
    if (from !== undefined && from !== "sea") start = from.bearing_deg;
    else if (from === undefined && arrivingFrom) start = bearingTo(arrivingFrom.at, [look.lng, look.lat]);
    else if (from === undefined && firstVia) start = bearingTo([look.lng, look.lat], firstVia.at) - sweep0;
    else {
      const s = seaBearing(look, centreZ, pitch0, ring, fill, ctx);
      if (!s) { err("framing", i, `no bearing puts the camera over the sea at fill ${fill}`); return null; }
      start = s.bearing;
    }
    start = ((start % 360) + 360) % 360;
    const sweep = sweepFrom(start);
    const end = (((start + sweep) % 360) + 360) % 360;
    // The height and the final stand-off from the fill, at the end's bearing (where the orbit comes to rest).
    let h: number, r1: number;
    if (beat.framing?.height_m !== undefined) {
      h = beat.framing.height_m;
      r1 = radiusForFillAtHeight(look, centreZ, end, h, ring, fill, ctx, fillBy);
    } else {
      const d = distanceForFill(look, centreZ, end, pitch0, ring, fill, ctx.width, ctx.height, fillBy, ctx.fov_deg);
      h = d * Math.cos(pitch0 * DEG); r1 = d * Math.sin(pitch0 * DEG);
    }
    // An orbit keeps its stand-off; the travel before it brings the camera there (its lead goes from one orbit's radius to the next's).
    const f: OrbitFrame = { look, centreZ, h: Math.round(h), r0: Math.round(r1), r1: Math.round(r1), start, end, sweep };
    frames.set(i, f);
    return f;
  };

  if (!plan.beats.length) err("plan", null, "the plan has no beats");
  const beatStarts: number[] = [];
  plan.beats.forEach((beat, i) => {
    beatStarts.push(shots.length);
    const m = beat.motion;
    const pace = beat.timing?.pace ?? 1;
    if (!(pace > 0)) { err("timing", i, "pace must be positive"); return; }
    const flowLimit = maxGroundFlow * pace;
    // A paced flight is the same flight stretched in time: speeds and rates times `pace`, accelerations times its square.
    const pace2 = (a: number): number => Math.round(a * pace * pace * 1000) / 1000;
    const eyeBefore = eye;
    eye = null;
    if (m.type === "eye") {
      prev = null; // the other motions continue from a look-at point, which an eye has not
      const pitch = beat.framing?.pitch_deg;
      if (!(pitch !== undefined && pitch >= 0 && pitch <= 85)) { err("framing", i, "an eye needs framing.pitch_deg between 0 and 85"); return; }
      const height = beat.framing?.height_m;
      if ((height === undefined) === (m.alt_m === undefined)) { err("framing", i, "an eye needs framing.height_m (above the ground) or motion.alt_m (above sea level), one of them"); return; }
      const ground = ctx.ground(m.at[0], m.at[1]);
      if (ground === null && height !== undefined) warn("framing", i, "the ground under the eye is not known and taken as 0 m");
      const alt = m.alt_m ?? round1((ground ?? 0) + height!);
      const above = alt - (ground ?? 0);
      if (!(above > 0)) { err("framing", i, `the eye is not above the ground (${Math.round(alt)} m, ground ${Math.round(ground ?? 0)} m)`); return; }
      if (m.speed_mps !== undefined && !(m.speed_mps > 0)) { err("motion", i, "speed_mps must be positive"); return; }
      const to: EyePose = { lng: m.at[0], lat: m.at[1], alt, bearing: m.bearing_deg, pitch };
      const rise = m.rise_m ?? 0;
      const from = eyeBefore ?? to;
      const moves = eyeBefore !== null && JSON.stringify(eyeBefore) !== JSON.stringify(to);
      const length = distanceTo([from.lng, from.lat], [to.lng, to.lat]);
      let duration = beat.timing?.duration_s;
      if (moves) {
        const planned = eyeDuration(from, to, rise, m.speed_mps ?? EYE_LIMITS.speed_mps, pace);
        if (duration !== undefined && duration < planned) warn("timing", i, `duration ${duration} s is faster than the eye's limits allow (${planned} s); ${planned} s used`);
        duration = Math.max(duration ?? 0, planned);
      } else {
        if (!(duration !== undefined && duration > 0)) { err("timing", i, "an eye that does not fly from the one before needs timing.duration_s"); return; }
        duration = round1(duration / pace);
      }
      // The way's lowest height over the ground, which holds no buildings.
      let lowest = Infinity;
      for (let k = 0; k <= 20; k++) {
        const u = k / 20;
        const g = ctx.ground(from.lng + (to.lng - from.lng) * u, from.lat + (to.lat - from.lat) * u) ?? 0;
        lowest = Math.min(lowest, from.alt + (to.alt - from.alt) * u + (moves ? rise * 4 * u * (1 - u) : 0) - g);
      }
      if (lowest < 1) warn("motion", i, `the eye's way comes within ${lowest.toFixed(1)} m of the ground`);
      shots.push({ type: "eye", subject: beat.subject, intent: beat.purpose, from, to, ...(moves && rise ? { rise_m: rise } : {}), duration_s: duration, easing: moves ? "easeInOut" : "linear" } as unknown as Shot);
      const c = cameraAtEye(to, ground ?? 0);
      reports.push({
        beat: i, motion: "eye", look_at: [+c.lng.toFixed(6), +c.lat.toFixed(6)], bearing: Math.round(to.bearing), pitch: round1(pitch), range_m: Math.round(c.distance), height_m: round1(above),
        camera_at: [to.lng, to.lat], camera_over_sea: ctx.isSea(to.lng, to.lat), sea_share: 0, fill: null, duration_s: duration,
        ...(moves ? { length_m: Math.round(length), min_clearance_m: round1(lowest) } : {}),
      });
      eye = to;
      return;
    }
    if (m.type === "follow") {
      prev = null; // a follow ends where its line does; the beat after it starts afresh
      const line = plan.lines?.[m.line];
      if (!line) { err("motion", i, `unknown line "${m.line}" (the plan names ${Object.keys(plan.lines ?? {}).join(", ") || "none"})`); return; }
      if (line.path.some((p) => p.length === 3) && !line.path.every((p) => p.length === 3)) { err("motion", i, `line "${m.line}": heights on some of its points only (all of a line's points carry a height, or none do)`); return; }
      if (line.path.length < 2 || distanceTo(line.path[0]!, line.path[1]!) < 0.5) { err("motion", i, `line "${m.line}" needs at least two points apart`); return; }
      const h = beat.framing?.height_m;
      if (!(h !== undefined && h > 0)) { err("framing", i, "a follow needs framing.height_m"); return; }
      const pitch = beat.framing?.pitch_deg ?? plan.defaults?.pitch_deg ?? DEFAULT_PITCH_DEG;
      if (!(pitch > 0 && pitch < 85)) { err("framing", i, "a follow needs framing.pitch_deg between 0 and 85"); return; }
      if (m.speed_mps !== undefined && !(m.speed_mps > 0)) { err("motion", i, "speed_mps must be positive"); return; }
      if (m.smooth_m !== undefined && !(m.smooth_m > 0)) { err("motion", i, "smooth_m must be positive"); return; }
      if (m.stops) {
        const seconds = beat.timing?.duration_s;
        if (!(seconds !== undefined && seconds > 3)) { err("timing", i, "a follow with stops needs timing.duration_s, more than 3 seconds"); return; }
        if (line.path.some((p) => p.length === 3)) { err("motion", i, `line "${m.line}": a follow with stops takes its heights from the ground, not from the line`); return; }
        const unused = (["speed_mps", "framing_at", "landmarks", "swing_s", "smooth_m"] as const).filter((k) => m[k] !== undefined);
        if (unused.length) warn("motion", i, `not used by a follow with stops: ${unused.join(", ")}`);
        if (beat.timing?.pace !== undefined) warn("timing", i, "a follow with stops takes its duration_s; pace is not used");
        const stops: TimedStop[] = [];
        for (const q of m.stops) {
          const s = plan.subjects[q.subject];
          if (!s) { err("subject", i, `stops: unknown subject "${q.subject}"`); return; }
          if (!(q.hold_s > 0) || !(q.height_m > 0) || !((q.radius_m ?? 1) > 0)) { err("motion", i, `stops: ${q.subject} needs a positive hold_s and height_m (and radius_m, when given)`); return; }
          if (q.pass !== undefined && !["sea", "land", "left", "right"].includes(q.pass)) { err("motion", i, `stops: ${q.subject}: pass is sea, land, left or right`); return; }
          if (q.gaze !== undefined && q.gaze !== "stop" && q.gaze !== "ahead") { err("motion", i, `stops: ${q.subject}: gaze is stop or ahead`); return; }
          const at = lookOf(s), st = s.structure ? standing(q.subject, i) : undefined;
          if (s.structure && !st) return;
          stops.push({ name: q.subject, at: [at.lng, at.lat], height: q.height_m, hold: q.hold_s, priority: q.priority ?? 0, ...(q.pass ? { pass: q.pass } : {}), ...(q.gaze === "ahead" ? { ahead: true } : {}), ...(q.radius_m !== undefined ? { radius: q.radius_m } : {}), ...(st ? { alt: (st.foot + st.top) / 2 } : {}) });
        }
        const f = timedFollow({ line: line.path, seconds, height: h, pitch, stops, ground: ctx.ground, isSea: ctx.isSea });
        if (f.dropped.length) warn("timing", i, `${seconds} s do not hold every stop: dropped ${f.dropped.map((q) => q.name).join(", ")}`);
        if (f.flow > MAX_FLOW) warn("timing", i, `${Math.round(f.length / 1000)} km in ${seconds} s goes by at ${f.flow.toFixed(1)} heights per second (comfortable: ${MAX_FLOW} at most)`);
        for (const q of f.wrongSide) warn("motion", i, `${q.name}: the camera is not over the ${q.pass} all the while it is held`);
        for (const q of f.hidden) warn("framing", i, `${q.name}: the ground hides it for part of the time it is held`);
        // A hold the gaze could not keep is named, with the seconds lost (#90).
        for (const q of f.unheld) warn("framing", i, `${q.stop.name}: the gaze is more than 5 degrees off it for ${q.lost.toFixed(1)} s of its hold`);
        // A stop that is looked at and yet is not in the frame for long is named, with what it got (#73).
        const tanV = Math.tan(ctx.fov_deg === undefined ? FOV / 2 : (ctx.fov_deg * Math.PI) / 360);
        for (const q of stops) {
          if (q.ahead || f.dropped.includes(q)) continue;
          const got = posesInFrame(f.eyes, q.at, q.alt ?? ctx.ground(q.at[0], q.at[1]) ?? 0, tanV, ctx.width / ctx.height) * f.step_s;
          const need = Math.min(q.hold, SEEN_S);
          if (got < need - 1e-9) warn("framing", i, `${q.name}: in the frame for ${(Math.floor(got * 10 + 1e-6) / 10).toFixed(1)} s on end, less than ${+need.toFixed(2)} s`);
        }
        if (f.unknownGround) warn("motion", i, `the ground is unknown under ${f.unknownGround} of ${f.eyes.length} poses; the height of the one before is used`);
        shots.push({ type: "poses", subject: beat.subject, intent: beat.purpose, step_s: f.step_s, eyes: f.eyes } as unknown as Shot);
        const e = f.eyes[f.eyes.length - 1]!, end: EyePose = { lng: e[0], lat: e[1], alt: e[2], bearing: e[3], pitch: e[4] };
        const c = cameraAtEye(end, ctx.ground(e[0], e[1]) ?? 0);
        reports.push({
          beat: i, motion: "follow", look_at: [+c.lng.toFixed(6), +c.lat.toFixed(6)], bearing: Math.round(end.bearing), pitch: round1(end.pitch), range_m: Math.round(c.distance), height_m: h,
          camera_at: [+e[0].toFixed(5), +e[1].toFixed(5)], camera_over_sea: ctx.isSea(e[0], e[1]), sea_share: 0, fill: null, duration_s: seconds,
          length_m: Math.round(f.length), min_clearance_m: Math.round(f.minClearance), stops: f.stops, top_m: Math.round(f.top),
        });
        eye = end;
        return;
      }
      if (beat.timing?.duration_s !== undefined) warn("timing", i, "a follow's seconds come from its speed; duration_s is not used (pace, speed_mps)");
      // E058: the line's points as framing keys, in geodesic metres along it — the measure followPath samples in.
      const along = [0];
      for (let k = 1; k < line.path.length; k++) along.push(along[k - 1]! + geodesicM(line.path[k - 1]!, line.path[k]!));
      const given = new Map<number, PlanFramingAt>();
      for (const q of m.framing_at ?? []) {
        if (!(Number.isInteger(q.point) && q.point >= 1 && q.point <= line.path.length)) { err("framing", i, `framing_at: line "${m.line}" has points 1 to ${line.path.length}, not ${q.point}`); return; }
        if (given.has(q.point)) { err("framing", i, `framing_at: point ${q.point} is given twice`); return; }
        if (!((q.height_m ?? h) > 0) || !((q.pitch_deg ?? pitch) > 0 && (q.pitch_deg ?? pitch) < 85)) { err("framing", i, `framing_at: point ${q.point} needs a positive height_m and a pitch_deg between 0 and 85`); return; }
        given.set(q.point, q);
      }
      const keys = [...new Set([1, ...given.keys(), line.path.length])].sort((x, y) => x - y)
        .map((point): FollowKey => ({ point, a: along[point - 1]!, h: given.get(point)?.height_m ?? h, p: given.get(point)?.pitch_deg ?? pitch }));
      const varies = keys.some((k) => k.h !== keys[0]!.h || k.p !== keys[0]!.p);
      const f = followPath(line.path, keys, ctx, m.smooth_m);
      if (f.error) { err("framing", i, f.error); return; }
      const first = keys[0]!, last = keys[keys.length - 1]!;
      const lead = first.h * Math.tan(first.p * DEG), leadEnd = last.h * Math.tan(last.p * DEG);
      const cap = m.speed_mps !== undefined ? m.speed_mps * pace : Infinity;
      // E058: slower where the path bends up or down (its second difference over 50 m either way), as speed² x bend is the vertical acceleration.
      const step = f.length / (f.camera.length - 1), k50 = Math.max(1, Math.round(50 / step));
      const bend = f.camera.map((c, n) => (n < k50 || n + k50 >= f.camera.length ? 0 : Math.abs(f.camera[n - k50]! - 2 * c + f.camera[n + k50]!) / (k50 * step) ** 2));
      const upDown = pace2(FOLLOW_VERTICAL_ACCEL);
      const speeds = f.clearance.map((c, n) => Math.max(5, Math.round(Math.min(cap, flowLimit * c, bend[n]! > 0 ? Math.sqrt(upDown / bend[n]!) : Infinity))));
      // The landmarks the gaze turns to on the way (E057 follow; the player's points of interest).
      // Points of the shot's own reach (`[lng, lat, alt, near, far]`) are let go of soon behind the camera, which suits a tower looked at
      // as it comes near; a landmark passed sideways is held while it goes by, so all share the shot's `pois_near_m` and `pois_far_m`
      // (the first landmark's that gives them).
      const pois: Array<[number, number, number]> = [];
      let reach: { near: number; far: number } | undefined;
      for (const lm of m.landmarks ?? []) {
        const s = plan.subjects[lm.subject];
        if (!s) { err("subject", i, `landmarks: unknown subject "${lm.subject}"`); return; }
        const near = lm.near_m ?? 300, far = lm.far_m ?? 700;
        if (!(far > near && near >= 0)) { err("motion", i, `landmarks: far_m must be larger than near_m (${lm.subject})`); return; }
        if (!reach && (lm.near_m !== undefined || lm.far_m !== undefined)) reach = { near, far };
        const where = lookOf(s), foot = ctx.ground(where.lng, where.lat) ?? 0;
        let alt = foot;
        if (s.structure) { const st = standing(lm.subject, i); if (!st) return; alt = st.foot + (lm.height_share ?? 0.5) * (st.top - st.foot); }
        pois.push([where.lng, where.lat, +alt.toFixed(1)]);
      }
      // The largest and smallest of a follow's samples, by loop: a long line has more samples than a call can take as
      // arguments (an 850 km line has about 170,000, and spreading them into Math.max overflows the stack).
      let cruise = 0;
      for (const v of speeds) if (v > cruise) cruise = v;
      shots.push({
        type: "track", subject: beat.subject, intent: beat.purpose, path: f.at.map((p, k): [number, number, number] => [p[0], p[1], +(f.camera[k]! - first.h).toFixed(3)]),
        speeds_mps: speeds, offset_m: 0, alt_m: Math.round(first.h * 10) / 10, lead_m: Math.round(lead), ...(pois.length ? { pois, ...(reach ? { pois_near_m: reach.near, pois_far_m: reach.far } : {}), ...(m.swing_s !== undefined ? { pois_smooth_s: m.swing_s } : {}) } : {}),
        ...(varies ? { leads_m: f.leads.map((v) => +v.toFixed(2)), drops_m: f.drops.map((v) => +v.toFixed(2)) } : { level_gaze: true }),
        motion: { cruise_mps: cruise, lateral_accel_mps2: pace2(TRACK_LIMITS.follow.lateralAccel), accel_mps2: pace2(TRACK_LIMITS.follow.accel), heading_dps: round1(TRACK_LIMITS.follow.headingRate * pace), gaze_dps: round1(TRACK_LIMITS.follow.gazeRate * pace), round_m: 0, time_scale: 1 },
      } as unknown as Shot);
      const end = f.at[f.at.length - 1]!;
      // Where the camera comes to rest: `lead` of line before the end.
      const k = Math.max(0, Math.min(f.at.length - 1, Math.round(((f.length - leadEnd) / f.length) * (f.at.length - 1))));
      let minClearance = Infinity;
      for (let q = 0; q <= k; q++) if (f.clearance[q]! < minClearance) minClearance = f.clearance[q]!;
      const bearing = bearingTo(f.at[k]!, end);
      reports.push({
        beat: i, motion: "follow", look_at: end, bearing: Math.round(bearing), pitch: round1(last.p), range_m: Math.round(last.h / Math.cos(last.p * DEG)), height_m: last.h,
        ...(varies ? { framed: keys.map((q) => ({ point: q.point, height_m: q.h, pitch_deg: q.p, lead_m: Math.round(q.h * Math.tan(q.p * DEG)) })) } : {}),
        camera_at: [+f.at[k]![0].toFixed(5), +f.at[k]![1].toFixed(5)], camera_over_sea: ctx.isSea(f.at[k]![0], f.at[k]![1]), sea_share: +sightOf({ lng: end[0], lat: end[1] }, bearing, leadEnd, ctx).seaShare.toFixed(2),
        fill: null, duration_s: null, length_m: Math.round(f.length - lead), min_clearance_m: Math.round(minClearance),
      });
      // E067: an `eye` after a follow flies from where the follow comes to rest (same place, height, bearing and pitch), so the two meet.
      eye = { lng: f.at[k]![0], lat: f.at[k]![1], alt: f.camera[k]!, bearing, pitch: last.p };
      return;
    }
    if (m.type === "travel") {
      const clearance = m.clearance_m ?? plan.defaults?.clearance_m ?? DEFAULT_CLEARANCE_M;
      const a = frameOf(i - 1), b = frameOf(i + 1);
      if (!a || !b) { err("motion", i, "a travel joins an orbit before it to an orbit after it (E046)"); prev = null; return; }
      const L = a.r1, hA = a.h;
      const S: [number, number] = [a.look.lng, a.look.lat], O: [number, number] = [b.look.lng, b.look.lat];
      // The camera starts where the orbit before ended (L from S, looking at S) and ends where the orbit after starts (L from O).
      const W = toward(S, a.end + 180, L);
      // The lead goes from L (the orbit before's stand-off) to Le (the orbit after's): the player's `lead_end_m`.
      const Le = b.r0;
      const Qj = toward(O, b.start + 180, Le), Qa = toward(O, b.start + 180, Le + ARRIVAL_LEG_M);
      type Pt = { at: [number, number]; cam: number | null; flow: number; name: string };
      const pts: Pt[] = [{ at: W, cam: a.centreZ + hA, flow: flowLimit, name: "start" }, { at: S, cam: a.centreZ + hA, flow: flowLimit, name: plan.beats[i - 1]!.subject }];
      const used = new Map<string, Standing>();
      for (const v of m.via) {
        const pl = placeAt(v.place);
        if (!pl) { err("motion", i, `unknown place "${v.place}" (the plan names ${Object.keys(plan.places ?? {}).join(", ") || "none"})`); continue; }
        const flow = v.max_ground_flow !== undefined ? v.max_ground_flow * pace : flowLimit;
        let height = v.height_m ?? null;
        if (v.of !== undefined || v.height_share !== undefined) {
          if (v.of === undefined || v.height_share === undefined) err("motion", i, `place "${v.place}": of and height_share go together`);
          else {
            const s = standing(v.of, i);
            if (s) { height = Math.round(s.foot + v.height_share * (s.top - s.foot)); used.set(s.name, s); }
          }
        }
        if (v.round) {
          const entry = bearingTo(pl.at, pts[pts.length - 1]!.at);
          const n = Math.max(1, Math.floor(Math.abs(v.round.sweep_deg) / ROUND_STEP_DEG));
          for (let k = 0; k <= n; k++) {
            const ang = entry + (v.round.sweep_deg * k) / n;
            pts.push({ at: toward(pl.at, ang, v.round.radius_m), cam: height, flow, name: `${v.place} ${Math.round(((ang % 360) + 360) % 360)}` });
          }
        } else pts.push({ at: pl.at, cam: height, flow, name: v.place });
      }
      // A point 1 m before the joint at the joint's height pins it: the player rounds corners over up to half of each leg, and a corner at
      // the joint blended the last leg's heights (up to the subject's ground) into the camera's (E046: the camera ended 7 m high).
      const Qp = toward(O, b.start + 180, Le + 1);
      // The straight arrival leg only when the last place is farther out than it: a closer one would make the route double back.
      const lastAt = pts[pts.length - 1]!.at;
      const lastOut = distanceTo(O, lastAt);
      if (lastOut > Le + ARRIVAL_LEG_M + 100) pts.push({ at: Qa, cam: null, flow: flowLimit, name: "arrival" });
      else if (lastOut < Le + 50) warn("motion", i, `the last place (${pts[pts.length - 1]!.name}) is within ${Math.round(Le + 50)} m of ${plan.beats[i + 1]!.subject}, inside the orbit's stand-off: the route turns back to the joint`);
      pts.push(
        { at: Qp, cam: b.centreZ + b.h, flow: flowLimit, name: "joint" },
        { at: Qj, cam: b.centreZ + b.h, flow: flowLimit, name: "joint" }, { at: O, cam: b.centreZ + b.h, flow: flowLimit, name: plan.beats[i + 1]!.subject },
      );
      // Auto heights: the highest ground on the legs either side, plus the clearance.
      const cams = pts.map((p, k) => p.cam ?? Math.round(Math.max(highestGround(pts[Math.max(0, k - 1)]!.at, p.at, ctx), highestGround(p.at, pts[Math.min(pts.length - 1, k + 1)]!.at, ctx)) + clearance));
      const groundAt = pts.map((p) => ctx.ground(p.at[0], p.at[1]) ?? 0);
      // Path heights are camera heights less the constant alt_m (the orbit before's height, so the pitch is continuous at the start);
      // the two look-at points lie on their ground.
      const path = pts.map((p, k): [number, number, number] => [p.at[0], p.at[1], round1(cams[k]! - hA)]);
      path[1]![2] = round1(a.centreZ); path[path.length - 1]![2] = round1(b.centreZ);
      const speeds = pts.map((p, k) => Math.max(5, Math.round(p.flow * Math.max(30, cams[k]! - groundAt[k]!))));
      const clears = pts.map((_, k) => cams[k]! - groundAt[k]!);
      const camPoints = clears.slice(0, -1); // the camera never stands at the last point (it stops L before it)
      const minClear = Math.min(...camPoints);
      if (minClear < clearance / 2) warn("motion", i, `the camera passes ${Math.round(minClear)} m over the ground at ${pts[camPoints.indexOf(minClear)]!.name} (DEM ground; structures are not in it)`);
      // E053: a standing subject is looked at in its middle, from a distance that goes with its height; the destination too, if it stands
      // (E046: the Oshima cranes came in at the frame's top edge, the gaze on the ground ahead until the last moment).
      const destination = plan.beats[i + 1]!.subject;
      const onTheWay = m.look_on_the_way ?? [];
      const names = plan.subjects[destination]?.structure && !onTheWay.includes(destination) ? [...onTheWay, destination] : onTheWay;
      const pois = names.map((name): number[] | null => {
        const pl = placeAt(name);
        if (pl) return [pl.at[0], pl.at[1], pl.alt_m ?? ctx.ground(pl.at[0], pl.at[1]) ?? 0];
        const subject = plan.subjects[name];
        if (subject?.structure) {
          const s = standing(name, i);
          if (!s) return null;
          used.set(name, s);
          const h = s.top - s.foot;
          return [s.look.lng, s.look.lat, round1(s.foot + h / 2), Math.round(STRUCTURE_NEAR * h), Math.round(STRUCTURE_FAR * h)];
        }
        if (subject) { const l = lookOf(subject); return [l.lng, l.lat, ctx.ground(l.lng, l.lat) ?? 0]; }
        err("motion", i, `look_on_the_way: unknown place or subject "${name}"`);
        return null;
      }).filter((p): p is number[] => p !== null);
      let length = 0;
      for (let k = 1; k < pts.length; k++) length += distanceTo(pts[k - 1]!.at, pts[k]!.at);
      shots.push({
        type: "track", subject: beat.subject, intent: beat.purpose, path, speeds_mps: speeds, offset_m: 0, alt_m: hA, lead_m: L, ...(Le !== L ? { lead_end_m: Le } : {}),
        ...(pois.length ? { pois, pois_near_m: 300, pois_far_m: 600 } : {}),
        motion: { cruise_mps: Math.max(...speeds), lateral_accel_mps2: pace2(TRACK_LIMITS.travel.lateralAccel), accel_mps2: pace2(TRACK_LIMITS.travel.accel), heading_dps: round1(TRACK_LIMITS.travel.headingRate * pace), round_m: 150, time_scale: 1 },
      } as unknown as Shot);
      const sight = sightOf(b.look, b.start, Le, ctx);
      reports.push({
        beat: i, motion: "travel", look_at: O, bearing: Math.round(b.start), pitch: round1(Math.atan2(Le, b.h) / DEG), range_m: Math.round(Math.hypot(Le, b.h)), height_m: b.h,
        camera_at: [+Qj[0].toFixed(5), +Qj[1].toFixed(5)], camera_over_sea: sight.overSea, sea_share: +sight.seaShare.toFixed(2), fill: null, duration_s: null,
        length_m: Math.round(length), min_clearance_m: Math.round(minClear),
        ...(used.size ? { structures: [...used.values()].map((u) => ({ name: u.name, foot_m: Math.round(u.foot), top_m: Math.round(u.top) })) } : {}),
      });
      prev = null; // the next beat is the orbit, which starts where the travel ends
      return;
    }
    const subject = plan.subjects[beat.subject];
    if (!subject) { err("subject", i, `unknown subject "${beat.subject}" (the plan names ${Object.keys(plan.subjects).join(", ") || "none"})`); return; }
    if (subject.footprint.length < 3) { err("subject", i, `subject "${beat.subject}" needs a footprint of at least 3 points`); return; }
    if (m.type === "orbit") {
      const f = frameOf(i);
      if (!f) { if (!diagnostics.some((d) => d.beat === i)) err("framing", i, "the orbit could not be placed"); return; }
      const sweep = f.sweep;
      const n = Math.max(1, Math.ceil(Math.abs(sweep) / ORBIT_STEP_DEG));
      const S: [number, number] = [f.look.lng, f.look.lat];
      // The camera's places: from the start's side round by the sweep, the stand-off going from r0 to r1.
      // Heights: the subject's ground at every point, so the camera is `h` above the subject (as the travel at the joint has it), not
      // above the ground under the camera (E046: the two differed by 10 m at the Oshima quay, a jump at the joint).
      const path = Array.from({ length: n + 1 }, (_, k): [number, number, number] => [...toward(S, f.start + 180 + (sweep * k) / n, f.r0 + ((f.r1 - f.r0) * k) / n), round1(f.centreZ)]);
      let length = 0;
      for (let k = 1; k < path.length; k++) length += distanceTo([path[k - 1]![0], path[k - 1]![1]], [path[k]![0], path[k]![1]]);
      const cruise = Math.max(5, Math.round(bearingRate * pace * DEG * Math.max(f.r0, f.r1)));
      const pitchEnd = Math.atan2(f.r1, f.h) / DEG, pitchStart = Math.atan2(f.r0, f.h) / DEG;
      shots.push({
        type: "track", subject: beat.subject, intent: beat.purpose, path, offset_m: 0, alt_m: f.h, lead_m: 0, look_at: { ...f.look, alt: round1(f.centreZ) },
        max_pitch_deg: Math.min(89, Math.ceil(Math.max(pitchStart, pitchEnd) + 4)),
        motion: { cruise_mps: cruise, lateral_accel_mps2: pace2(TRACK_LIMITS.orbit.lateralAccel), accel_mps2: pace2(TRACK_LIMITS.orbit.accel), heading_dps: round1(bearingRate * pace * 1.5), round_m: 0, time_scale: 1 },
      } as unknown as Shot);
      const sight = sightOf(f.look, f.end, f.r1, ctx);
      reports.push({
        beat: i, motion: "orbit", look_at: S, bearing: Math.round(f.end), pitch: round1(pitchEnd), range_m: Math.round(Math.hypot(f.r1, f.h)), height_m: f.h,
        camera_at: [+sight.cameraAt[0].toFixed(5), +sight.cameraAt[1].toFixed(5)], camera_over_sea: sight.overSea, sea_share: +sight.seaShare.toFixed(2),
        fill: beat.framing?.fill ?? null, duration_s: null, length_m: Math.round(length), sweep_deg: Math.round(sweep),
      });
      prev = { subject: beat.subject, look: f.look, bearing: f.end, pitch: pitchEnd, distance: Math.hypot(f.r1, f.h), r: f.r1, h: f.h };
      return;
    }
    if (m.type === "crane") {
      const h1 = beat.framing?.height_m;
      if (!prev || prev.subject !== beat.subject) { err("motion", i, "a crane continues the beat before it on the same subject (E046)"); return; }
      if (!(h1 !== undefined && h1 > 0)) { err("framing", i, "a crane needs framing.height_m"); return; }
      // Planned like a dolly: the height's log rate with easeInOut peaks at 3 |ln(h1/h0)| / T, kept under the ground-flow limit.
      const planned = Math.ceil(((EASE_IN_OUT_PEAK * Math.abs(Math.log(h1 / prev.h))) / flowLimit) * 10) / 10;
      let duration = beat.timing?.duration_s;
      if (duration !== undefined && duration < planned) warn("timing", i, `duration ${duration} s is faster than the ground-flow limit allows (${planned} s); ${planned} s used`);
      duration = Math.max(duration ?? 0, planned);
      shots.push({ type: "crane", subject: beat.subject, intent: beat.purpose, look_at: prev.look, to: { alt_m: h1 }, duration_s: duration, easing: "easeInOut" } as unknown as Shot);
      const pitch = Math.atan2(prev.r, h1) / DEG;
      const sight = sightOf(prev.look, prev.bearing, prev.r, ctx);
      reports.push({
        beat: i, motion: "crane", look_at: [prev.look.lng, prev.look.lat], bearing: Math.round(prev.bearing), pitch: round1(pitch), range_m: Math.round(Math.hypot(prev.r, h1)), height_m: h1,
        camera_at: [+sight.cameraAt[0].toFixed(5), +sight.cameraAt[1].toFixed(5)], camera_over_sea: sight.overSea, sea_share: +sight.seaShare.toFixed(2), fill: null, duration_s: duration,
      });
      prev = { ...prev, pitch, distance: Math.hypot(prev.r, h1), h: h1 };
      return;
    }
    // E046: a hold without a fill rests where the beat before on the same subject left the camera (a pause after an orbit or a crane).
    if (m.type === "hold" && beat.framing?.fill === undefined && prev && prev.subject === beat.subject) {
      if (!(beat.timing?.duration_s !== undefined && beat.timing.duration_s > 0)) { err("timing", i, "a hold needs timing.duration_s"); return; }
      const duration = round1(beat.timing.duration_s / pace);
      const range = Math.round(prev.distance * 10) / 10;
      shots.push({ type: "hold", subject: beat.subject, intent: beat.purpose, look_at: prev.look, camera: { bearing: +prev.bearing.toFixed(2), pitch: +prev.pitch.toFixed(2), range_m: range }, duration_s: duration, easing: "linear" } as Shot);
      const sight = sightOf(prev.look, prev.bearing, prev.r, ctx);
      reports.push({
        beat: i, motion: "hold", look_at: [prev.look.lng, prev.look.lat], bearing: Math.round(prev.bearing), pitch: round1(prev.pitch), range_m: Math.round(range), height_m: Math.round(prev.h),
        camera_at: [+sight.cameraAt[0].toFixed(5), +sight.cameraAt[1].toFixed(5)], camera_over_sea: sight.overSea, sea_share: +sight.seaShare.toFixed(2), fill: null, duration_s: duration,
      });
      return;
    }
    // hold and dolly (E044)
    const fill = beat.framing?.fill;
    if (!(fill !== undefined && fill > 0)) { err("framing", i, "fill must be positive"); return; }
    const ring = densify(subject.footprint);
    const look = lookOf(subject);
    const centreZ = ctx.ground(look.lng, look.lat) ?? 0;
    let pitch = beat.framing?.pitch_deg ?? plan.defaults?.pitch_deg ?? DEFAULT_PITCH_DEG;
    const from = beat.framing?.from ?? plan.defaults?.from ?? "sea";
    let p: Placement | null;
    if (m.type === "dolly") {
      if (!prev || prev.subject !== beat.subject) { err("motion", i, "a dolly continues the beat before it on the same subject (v0)"); return; }
      pitch = prev.pitch;
      p = place(look, centreZ, prev.bearing, pitch, ring, fill, ctx);
    } else {
      const sideKey = `${beat.subject} ${JSON.stringify(from)}`;
      const known = bearings.get(sideKey);
      if (known !== undefined) p = place(look, centreZ, known, pitch, ring, fill, ctx);
      else if (from === "sea") p = seaBearing(look, centreZ, pitch, ring, fill, ctx);
      else p = place(look, centreZ, from.bearing_deg, pitch, ring, fill, ctx);
      if (!p) { err("framing", i, `no bearing puts the camera over the sea at fill ${fill} and pitch ${pitch} (try a larger fill or another side)`); return; }
      bearings.set(sideKey, p.bearing);
    }
    if (!p.overSea && from === "sea") warn("framing", i, `the camera ends over land (${p.cameraAt[0].toFixed(5)}, ${p.cameraAt[1].toFixed(5)}), not the sea`);
    const range = Math.round(p.distance);
    let duration = beat.timing?.duration_s;
    if (m.type === "dolly") {
      const planned = dollyDuration(prev!.distance, range, flowLimit, pitch);
      if (duration !== undefined && duration < planned) warn("timing", i, `duration ${duration} s is faster than the ground-flow limit allows (${planned} s); ${planned} s used`);
      duration = Math.max(duration ?? 0, planned);
      if (duration === 0) { warn("motion", i, "the dolly does not move (same framing as the beat before); dropped"); return; }
      shots.push({ type: "dolly", subject: beat.subject, intent: beat.purpose, look_at: look, to: { range_m: range }, duration_s: duration, easing: "easeInOut" } as Shot);
    } else {
      if (!(duration !== undefined && duration > 0)) { err("timing", i, "a hold needs timing.duration_s"); return; }
      shots.push({ type: "hold", subject: beat.subject, intent: beat.purpose, look_at: look, camera: { bearing: p.bearing, pitch, range_m: range }, duration_s: (duration = round1(duration / pace)), easing: "linear" } as Shot);
    }
    reports.push({
      beat: i, motion: m.type, look_at: [look.lng, look.lat], bearing: p.bearing, pitch, range_m: range,
      height_m: Math.round(range * Math.cos(pitch * DEG)), camera_at: [+p.cameraAt[0].toFixed(5), +p.cameraAt[1].toFixed(5)],
      camera_over_sea: p.overSea, sea_share: +p.seaShare.toFixed(2), fill, duration_s: duration,
    });
    prev = { subject: beat.subject, look, bearing: p.bearing, pitch, distance: range, r: range * Math.sin(pitch * DEG), h: range * Math.cos(pitch * DEG) };
  });
  // E067: a beat's `timing.join_s` smooths its joint with the beat before (each beat made one shot, in order).
  reports.forEach((r, k) => {
    const j = plan.beats[r.beat]?.timing?.join_s;
    if (j === undefined || !shots[k]) return;
    if (!(j > 0)) { err("timing", r.beat, "join_s must be positive"); return; }
    if (r.beat === 0) warn("timing", r.beat, "join_s joins a beat to the one before; the first beat has none");
    (shots[k] as { join_s?: number }).join_s = j;
  });
  // A travel starts where the orbit before it ended, but the player rounds the corner at that orbit's subject, the point looked at, so the
  // gaze can start off it (by degrees of pitch when the route climbs steeply). Where it does, and the plan gives no join, one is written.
  if (!diagnostics.some((d) => d.severity === "error")) reports.forEach((r, k) => {
    if (r.motion !== "travel" || k === 0 || !shots[k] || plan.beats[r.beat]?.timing?.join_s !== undefined) return;
    const pair = parseShotScript(JSON.parse(JSON.stringify({ shots: [shots[k - 1], shots[k]] }))).shots;
    const { segments } = buildTimeline(pair, cameraOfMapView({ lng: 0, lat: 0, zoom: 14, bearing: 0, pitch: 60 }, ctx.height), ctx.height, ctx.ground);
    const a = segments[0]!.at(1), b = segments[1]!.at(0), [p, q] = [a, b].map((c) => {
      const out = c.distance * Math.sin(c.pitch * DEG);
      return { at: toward([c.lng, c.lat], c.bearing + 180, out), up: (c.elevation ?? 0) + c.distance * Math.cos(c.pitch * DEG) };
    }) as [{ at: [number, number]; up: number }, { at: [number, number]; up: number }];
    const pitch = Math.abs(b.pitch - a.pitch), bearing = Math.abs(((((b.bearing - a.bearing) % 360) + 540) % 360) - 180);
    if (Math.max(pitch, bearing) <= CUT_TURN_DEG && Math.hypot(distanceTo(p.at, q.at), q.up - p.up) <= CUT_JUMP_M) return;
    // The join turns at most 1.5 times as fast as evenly: seconds enough for JOIN_PITCH_DPS and for the plan's bearing rate.
    (shots[k] as { join_s?: number }).join_s = Math.ceil(10 * Math.max(MIN_JOIN_S, (1.5 * pitch) / JOIN_PITCH_DPS, (1.5 * bearing) / bearingRate)) / 10;
  });
  // A beat's caption goes on each shot the beat made.
  plan.beats.forEach((beat, i) => {
    if (typeof beat.caption !== "string" || beat.caption === "") return;
    for (let k = beatStarts[i] ?? 0; k < (beatStarts[i + 1] ?? shots.length); k++) (shots[k] as unknown as Record<string, unknown>).caption = beat.caption;
  });
  return { shots, reports, diagnostics };
}

/** The compiled shots as a shot script (the JSON the player and the linter read). */
export function shotScriptOf(plan: DirectorPlan, result: CompileResult, source: string): Record<string, unknown> {
  return {
    _note: `Compiled from the director plan ${source} (E044, director-plan.ts of michiyuki): edit the plan, not this file. ${plan.intent ?? ""}`.trim(),
    _plan: source,
    shots: result.shots,
  };
}

/** The zoom MapLibre shows a compiled hold at (for the linter's --start). */
export function zoomOfRange(range: number, heightPx: number, lat: number): number {
  return zoomForDistance(range, heightPx, lat);
}
