// Does this version move a tour as the version before it did? (documents/acceptance.md)
//
//   npm run check:motion                               the examples, against the release before this one
//   npm run check:motion -- --against v0.8.0 my.json   your own scripts and plans, against the version you are on
//
// Needs dist/ (`npm run build`) and the release's tag in the clone (`git fetch --tags`). Fails when
// - a compiled shot script gives another camera or another length,
// - a plan compiled again gives another camera and the newest section of CHANGELOG.md does not name it (its file or folder name),
// - an export, or a field of a schema, is gone and that section does not name it.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The same camera: the eye within a millimeter, the angles within a thousandth of a degree, the length within a millisecond. */
const SAME_M = 0.001, SAME_DEG = 0.001, SAME_S = 0.001;
const STEP_S = 0.1;

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 }).trim();
const args = process.argv.slice(2), at = args.indexOf("--against");
const before = at >= 0 ? args.splice(at, 2)[1] : lastRelease();
/** The newest release that is not this very commit. */
function lastRelease() {
  const here = new Set(git("tag", "--points-at", "HEAD").split("\n"));
  const tag = git("tag", "--list", "v*", "--sort=-version:refname").split("\n").find((t) => t && !here.has(t));
  if (!tag) throw new Error("no release tag in this clone: git fetch --tags");
  return tag;
}

const dir = mkdtempSync(join(tmpdir(), "michiyuki-"));
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
execFileSync("tar", ["-x", "-C", dir], { input: execFileSync("git", ["archive", before, "package.json", "dist", "schema"], { cwd: root, maxBuffer: 1 << 28 }) });
const load = async (from) => ({ core: await import(pathToFileURL(join(from, "dist/michiyuki.js"))), map: await import(pathToFileURL(join(from, "dist/maplibre.js"))) });
const old = await load(dir), now = await load(root);
const newest = readFileSync(join(root, "CHANGELOG.md"), "utf8").split(/^## /m)[1] ?? "";
// Nothing written since that release: its own section does not speak for what changed after it.
const news = newest.split(/\s/)[0] === before.slice(1) ? "" : newest;
const named = (name) => news.toLowerCase().includes(name.toLowerCase());

const failures = [];
const M = 40075016.68557849 / 360, turn = (a, b) => Math.abs(((((b - a + 180) % 360) + 360) % 360) - 180);
/** The greatest differences between two tours: metres, degrees, seconds of length, and the seconds of the tour that differ. */
function compare(a, b) {
  const d = { m: 0, deg: 0, s: Math.abs(a.duration - b.duration), from: NaN, to: NaN, differ: 0, frames: 0 };
  for (let k = 0; k * STEP_S <= Math.min(a.duration, b.duration); k++) {
    const t = k * STEP_S, x = a.sample(t).camera, y = b.sample(t).camera, p = old.core.eyeOf(x), q = now.core.eyeOf(y);
    const m = Math.hypot((q.lng - p.lng) * M * Math.cos(p.lat * Math.PI / 180), (q.lat - p.lat) * M, q.alt - p.alt);
    const deg = Math.max(turn(p.bearing, q.bearing), Math.abs(q.pitch - p.pitch));
    d.frames++;
    d.m = Math.max(d.m, m); d.deg = Math.max(d.deg, deg);
    if (!(m <= SAME_M && deg <= SAME_DEG)) { if (!d.differ++) d.from = t; d.to = t; }
  }
  d.same = !d.differ && d.s <= SAME_S;
  return d;
}
const grounds = { flat: () => 0, hills: (lng, lat) => 200 + 180 * Math.sin(lng * 300) * Math.cos(lat * 260) };
const compile = (lib, j, ground) => {
  try { return { tour: lib.core.compileTour(j, { viewport: { width: 1280, height: 720 }, world: { ground, isSea: () => true, top: (lng, lat) => ground(lng, lat) + 100 } }) }; }
  catch (e) { return { error: e instanceof Error ? e.message : String(e) }; }
};

const files = args.length ? args : git("ls-files", "examples/*.json", "test/motion/*.json").split("\n").map((f) => join(root, f));
let scripts = 0, plans = 0, frames = 0;
for (const file of files) {
  const j = JSON.parse(readFileSync(file, "utf8")), plan = Array.isArray(j.beats);
  if (!plan && !Array.isArray(j.shots)) { if (args.length) failures.push(`${file}: neither a shot script nor a plan`); continue; }
  const short = file.startsWith(root) ? file.slice(root.length + 1) : file;
  // "examples/unzen/plan.json" goes by "unzen", "recipes/fly-over.json" by "fly-over".
  const name = /^(plan|shots)\.json$/.test(basename(file)) ? basename(dirname(file)) : basename(file, ".json").replace(/\.(plan|shots)$/, "");
  if (plan) plans++; else scripts++;
  let compared = 0;
  for (const [where, ground] of Object.entries(grounds)) {
    const a = compile(old, j, ground), b = compile(now, j, ground);
    if (a.error) { if (!b.error) console.log(`new     ${short} (${where}): ${before} does not compile it`); continue; }
    if (b.error) { failures.push(`${short} (${where}): compiled in ${before}, now: ${b.error}`); continue; }
    const d = compare(a.tour, b.tour);
    frames += d.frames; compared++;
    if (d.same) continue;
    const said = plan && named(name);
    const what = `${short} (${where}): ${d.m.toFixed(3)} m, ${d.deg.toFixed(3)} degrees at most${d.differ ? `, between ${d.from.toFixed(1)} and ${d.to.toFixed(1)} s` : ""}; ${a.tour.duration.toFixed(1)} s, now ${b.tour.duration.toFixed(1)} s`;
    console.log(`${said ? "changed" : "CHANGED"} ${what}`);
    if (!said) failures.push(args.length ? what : plan ? `${what}. Name "${name}" in the newest section of CHANGELOG.md, with what changes` : `${what}. A compiled script must play as before`);
  }
  if (!compared) console.log(`skipped ${short}: does not compile over the check's made-up ground, before or now`);
}

if (!args.length) {
  const gone = (what, a, b) => { for (const k of a) if (!b.has(k) && !named(k)) failures.push(`${what} "${k}" is gone and the newest section of CHANGELOG.md does not say so`); };
  gone("the export", Object.keys(old.core), new Set(Object.keys(now.core)));
  gone("the export (maplibre)", Object.keys(old.map), new Set(Object.keys(now.map)));
  const fields = (file) => { const out = new Set(), walk = (v) => { if (v && typeof v === "object") { if (v.properties && typeof v.properties === "object") for (const k of Object.keys(v.properties)) out.add(k); Object.values(v).forEach(walk); } }; walk(JSON.parse(readFileSync(file, "utf8"))); return out; };
  for (const s of git("ls-tree", "--name-only", `${before}:schema`).split("\n").filter((f) => f.endsWith(".json"))) gone(`${s}: the field`, fields(join(dir, "schema", s)), fields(join(root, "schema", s)));
}
console.log(`against ${before}: ${scripts} shot scripts and ${plans} plans, ${frames} frames, over flat ground and hills`);
if (failures.length) { console.error(`\n${failures.length} not accepted (documents/acceptance.md):\n- ${failures.join("\n- ")}`); process.exitCode = 1; }
