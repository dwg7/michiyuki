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
/**
 * Writes a shot script (as parsed JSON) in its packed form: a new object with `packed: "delta1"` at the top
 * and the per-point arrays of tracks and poses as integer differences. The input is not changed. Packing rounds to the
 * quanta named above, which are the precisions the compiler itself writes, bar longitude and latitude, which
 * it rounds to 1e-7 degrees.
 */
export declare function packShotScript(script: unknown): Record<string, unknown>;
/** The inverse of packShotScript. Throws on a packing it does not know. */
export declare function unpackShotScript(script: unknown): Record<string, unknown>;
