/**
 * Packed shot scripts (`packed: "delta1"`).
 *
 * A compiled track carries one value per path point — the path itself, `speeds_mps`, `leads_m`, `drops_m`, a
 * `timing` — and on a long tour those arrays are most of the file. Their values repeat themselves: absolute
 * coordinates written to seven decimals at every point, speeds sitting at their cap for a thousand points,
 * leads moving a centimetre a point. A packed script writes the same arrays as integers on a stated quantum,
 * the first value whole and each after it as its difference from the one before:
 *
 * - longitude and latitude: 1e-7 degrees (about a centimetre);
 * - path heights: 1e-3 m (the precision the compiler itself writes);
 * - `leads_m`, `drops_m` and `timing.s`: 1e-2 m (again the compiler's precision);
 * - `speeds_mps`: 1 m/s; `timing.t`: 1e-3 s;
 * - a `poses` shot's eyes, column by column: longitude and latitude 1e-7 degrees, height 1e-2 m, bearing and pitch 1e-3 degrees.
 *
 * `parseShotScript` unpacks a packed script before it reads it, so the player, the checks and the tools see
 * the same shots either way: the packing is a way of writing a shot script, not another kind of script. It is
 * still JSON, still one shot per object, and a packed array can be read by hand as a starting value and a run
 * of steps. Measured on the New Chitose to Haneda tour (223,180 track points): 12,209,051 bytes of script,
 * 5,274,516 packed this way, before any compression either way, and the packed script parses to the same path
 * at every point (that tour's values already sit on the quanta).
 */

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A quantum as a divisor and the decimals it names: unpacking rounds to those decimals, so a value comes back as the very number its written form names. */
interface Quantum { div: number; dec: number }
const LNG_LAT_Q: Quantum = { div: 1e7, dec: 7 };
const ALT_Q: Quantum = { div: 1e3, dec: 3 };
const METRE_Q: Quantum = { div: 1e2, dec: 2 };
const SPEED_Q: Quantum = { div: 1, dec: 0 };
const TIME_Q: Quantum = { div: 1e3, dec: 3 };

/** One array, packed: quantized integers, the first whole, the rest differences. */
function packArray(values: readonly number[], quantum: Quantum): number[] {
  const out: number[] = [];
  let prev = 0;
  for (const v of values) {
    const q = Math.round(v * quantum.div);
    out.push(q - prev);
    prev = q;
  }
  return out;
}

/** The inverse of packArray; a packed value that is not an integer is not a packed script. */
function unpackArray(values: unknown, quantum: Quantum, where: string): number[] {
  if (!Array.isArray(values)) throw new Error(`${where}: a packed array must be an array`);
  const out: number[] = [];
  let acc = 0;
  for (const v of values) {
    if (typeof v !== "number" || !Number.isInteger(v)) throw new Error(`${where}: packed values are integers`);
    acc += v;
    out.push(Number((acc / quantum.div).toFixed(quantum.dec)));
  }
  return out;
}

type Packer = (shot: Record<string, unknown>) => Record<string, unknown>;

const packTrack: Packer = (shot) => {
  const out: Record<string, unknown> = { ...shot };
  const path = shot.path;
  if (!Array.isArray(path)) throw new Error("packShotScript: a track's path must be an array");
  const lng = packArray(path.map((p) => (p as number[])[0]!), LNG_LAT_Q);
  const lat = packArray(path.map((p) => (p as number[])[1]!), LNG_LAT_Q);
  const withAlt = Array.isArray(path[0]) && (path[0] as unknown[]).length === 3;
  const alt = withAlt ? packArray(path.map((p) => (p as number[])[2]!), ALT_Q) : undefined;
  out.path = lng.map((_, k) => (alt ? [lng[k]!, lat[k]!, alt[k]!] : [lng[k]!, lat[k]!]));
  if (Array.isArray(shot.speeds_mps)) out.speeds_mps = packArray(shot.speeds_mps as number[], SPEED_Q);
  if (Array.isArray(shot.leads_m)) out.leads_m = packArray(shot.leads_m as number[], METRE_Q);
  if (Array.isArray(shot.drops_m)) out.drops_m = packArray(shot.drops_m as number[], METRE_Q);
  if (isObject(shot.timing)) {
    const t = { ...(shot.timing as Record<string, unknown>) };
    if (Array.isArray(t.t)) t.t = packArray(t.t as number[], TIME_Q);
    if (Array.isArray(t.s)) t.s = packArray(t.s as number[], METRE_Q);
    out.timing = t;
  }
  return out;
};

const unpackTrack = (shot: Record<string, unknown>, where: string): Record<string, unknown> => {
  const out: Record<string, unknown> = { ...shot };
  const path = shot.path;
  if (!Array.isArray(path)) throw new Error(`${where}: a track's path must be an array`);
  const lng = unpackArray(path.map((p) => (p as number[])[0]), LNG_LAT_Q, `${where}: path`);
  const lat = unpackArray(path.map((p) => (p as number[])[1]), LNG_LAT_Q, `${where}: path`);
  const withAlt = Array.isArray(path[0]) && (path[0] as unknown[]).length === 3;
  const alt = withAlt ? unpackArray(path.map((p) => (p as number[])[2]), ALT_Q, `${where}: path`) : undefined;
  out.path = lng.map((v, k) => (alt ? [v, lat[k]!, alt[k]!] : [v, lat[k]!]));
  if (Array.isArray(shot.speeds_mps)) out.speeds_mps = unpackArray(shot.speeds_mps, SPEED_Q, `${where}: speeds_mps`);
  if (Array.isArray(shot.leads_m)) out.leads_m = unpackArray(shot.leads_m, METRE_Q, `${where}: leads_m`);
  if (Array.isArray(shot.drops_m)) out.drops_m = unpackArray(shot.drops_m, METRE_Q, `${where}: drops_m`);
  if (isObject(shot.timing)) {
    const t = { ...(shot.timing as Record<string, unknown>) };
    if (Array.isArray(t.t)) t.t = unpackArray(t.t, TIME_Q, `${where}: timing.t`);
    if (Array.isArray(t.s)) t.s = unpackArray(t.s, METRE_Q, `${where}: timing.s`);
    out.timing = t;
  }
  return out;
};

/** The quanta of a pose: longitude, latitude, height, bearing, pitch. Each column is differenced along the shot. */
const POSE_Q: readonly Quantum[] = [LNG_LAT_Q, LNG_LAT_Q, METRE_Q, TIME_Q, TIME_Q];

const mapPoses = (shot: Record<string, unknown>, where: string, pack: boolean): Record<string, unknown> => {
  const eyes = shot.eyes;
  if (!Array.isArray(eyes) || !eyes.every((q) => Array.isArray(q) && q.length === 5)) throw new Error(`${where}: eyes must be rows of five numbers`);
  const columns = POSE_Q.map((q, c) => {
    const values = eyes.map((row) => (row as number[])[c]!);
    return pack ? packArray(values, q) : unpackArray(values, q, `${where}: eyes`);
  });
  return { ...shot, eyes: eyes.map((_, k) => columns.map((col) => col[k]!)) };
};

const mapShots = (script: unknown, pack: boolean): Record<string, unknown> => {
  if (!isObject(script) || !Array.isArray(script.shots)) throw new Error("a shot script is an object with a `shots` array");
  const shots = script.shots.map((raw, i) => {
    if (isObject(raw) && raw.type === "poses") return mapPoses(raw, `shot ${i + 1}`, pack);
    if (!isObject(raw) || raw.type !== "track") return raw;
    return pack ? packTrack(raw) : unpackTrack(raw, `shot ${i + 1}`);
  });
  return { ...script, shots };
};

/**
 * Writes a shot script (as parsed JSON) in its packed form: a new object with `packed: "delta1"` at the top
 * and the per-point arrays of tracks and poses as integer differences. The input is not changed. Packing rounds to the
 * quanta named above, which are the precisions the compiler itself writes, bar longitude and latitude, which
 * it rounds to 1e-7 degrees.
 */
export function packShotScript(script: unknown): Record<string, unknown> {
  if (isObject(script) && script.packed !== undefined) throw new Error("packShotScript: the script is already packed");
  return { ...mapShots(script, true), packed: "delta1" };
}

/** The inverse of packShotScript. Throws on a packing it does not know. */
export function unpackShotScript(script: unknown): Record<string, unknown> {
  if (!isObject(script)) throw new Error("a shot script is an object with a `shots` array");
  if (script.packed !== "delta1") throw new Error(`unpackShotScript: unknown packing ${JSON.stringify(script.packed)}`);
  const { packed: _packed, ...rest } = mapShots(script, false);
  return rest;
}
