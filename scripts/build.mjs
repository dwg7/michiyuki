// dist/: one ES module and its types, committed at each tag. `node scripts/build.mjs <out dir>`.
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { build } from "esbuild";

const out = process.argv[2] ?? "dist";
rmSync(out, { recursive: true, force: true });
await build({ entryPoints: ["src/index.ts"], bundle: true, format: "esm", target: "es2022", external: ["maplibre-gl"], charset: "utf8", outfile: `${out}/michiyuki.js`, logLevel: "warning" });
execFileSync("npx", ["tsc", "-p", "tsconfig.build.json", "--outDir", `${out}/types`], { stdio: "inherit" });
