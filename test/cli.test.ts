import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { deflateSync } from "node:zlib";

import { parseShotScript } from "../src/index.js";

const crc = (b: Buffer): number => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
const chunk = (type: string, body: Buffer): Buffer => {
  const t = Buffer.concat([Buffer.from(type, "latin1"), body]), out = Buffer.alloc(t.length + 8);
  out.writeUInt32BE(body.length, 0); t.copy(out, 4); out.writeUInt32BE(crc(t), t.length + 4);
  return out;
};
/** A flat Terrarium tile at `height` metres. */
const png = (height: number, size = 4): Buffer => {
  const v = height + 32768, head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  const row = Buffer.from([0, ...Array.from({ length: size }, () => [Math.floor(v / 256), v % 256, 0]).flat()]);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", head), chunk("IDAT", deflateSync(Buffer.concat(Array.from({ length: size }, () => row)))), chunk("IEND", Buffer.alloc(0))]);
};
const plan = {
  title: "t", subjects: { s: { name: "s", footprint: [[10, 50], [10.01, 50], [10.01, 50.006], [10, 50.006]] } },
  beats: [{ purpose: "see", subject: "s", framing: { fill: 0.8, from: { bearing_deg: 0 } }, motion: { type: "hold" }, timing: { duration_s: 5 } }],
};
const cli = (...args: string[]): string => execFileSync("node", [join(process.cwd(), "cli/michiyuki.mjs"), ...args], { encoding: "utf8", stdio: "pipe" });

test("michiyuki compile: a plan becomes a shot script with its checks; without elevation it says what was not checked", () => {
  const dir = mkdtempSync(join(tmpdir(), "michiyuki-"));
  try {
    writeFileSync(join(dir, "plan.json"), JSON.stringify(plan));
    assert.match(cli("compile", join(dir, "plan.json"), "-o", join(dir, "flat.json")), /not checked: clearance, data-edge/);
    const flat = JSON.parse(readFileSync(join(dir, "flat.json"), "utf8"));
    assert.equal(parseShotScript(flat).shots.length, 1);
    assert.deepEqual(flat._check.notChecked, ["clearance", "data-edge"]);
    // Every tile around 10E 50N at zoom 10, at 100 m.
    for (let x = 539; x <= 541; x++) for (let y = 345; y <= 349; y++) { mkdirSync(join(dir, "dem", String(x)), { recursive: true }); writeFileSync(join(dir, "dem", String(x), `${y}.png`), png(100)); }
    assert.match(cli("compile", join(dir, "plan.json"), "-o", join(dir, "hill.json"), "--dem", join(dir, "dem/{x}/{y}.png"), "--dem-zoom", "10"), /not checked: data-edge\n/);
    const hill = JSON.parse(readFileSync(join(dir, "hill.json"), "utf8"));
    assert.deepEqual(hill._check.diagnostics, []);
    assert.throws(() => cli("compile", join(dir, "hill.json"), "-o", join(dir, "no.json")), /not a director plan/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
