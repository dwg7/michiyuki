// The two joints of the tour, exactly: where the camera of the run (the `follow`) starts and where it comes to rest, taken from the
// compiled tour (michiyuki's `trackPointAt`), so that the eye beats before and after it start and end in the same pose (a smooth joint).
// Run after make-plan.py; it writes joints.json, which make-plan.py reads on its next run.
import { readFileSync, writeFileSync } from "node:fs";
import { compileTour, trackPointAt } from "../../dist/michiyuki.js";

const here = new URL(".", import.meta.url).pathname;
const plan = JSON.parse(readFileSync(here + "plan.json", "utf8"));
const tour = compileTour(plan, { viewport: { width: 1280, height: 800 }, world: { ground: () => 3 } });
const run = plan.beats.findIndex((b) => b.motion.type === "follow");
const seg = tour.timeline.segments[run], t0 = seg.start, t1 = seg.start + seg.duration; // the run's own seconds, not the reports' rounded ones
const pose = (t) => {
  const p = trackPointAt(tour.timeline, t), c = tour.sample(t).camera;
  return { at: [+p.lng.toFixed(7), +p.lat.toFixed(7)], alt_m: +p.up.toFixed(2), bearing_deg: +(((c.bearing % 360) + 360) % 360).toFixed(2), pitch_deg: +c.pitch.toFixed(2) };
};
const joints = { start: pose(t0 + 1e-6), rest: pose(t1 - 1e-6) };
writeFileSync(here + "joints.json", JSON.stringify(joints, null, 1) + "\n");
console.log(JSON.stringify(joints));
