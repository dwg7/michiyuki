// dist/: one ES module and its types, committed at each tag. `node scripts/build.mjs <out dir>`.
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { build } from "esbuild";

const out = process.argv[2] ?? "dist";
rmSync(out, { recursive: true, force: true });
await build({ entryPoints: ["src/index.ts"], bundle: true, format: "esm", target: "es2022", external: ["maplibre-gl"], charset: "utf8", outfile: `${out}/michiyuki.js`, logLevel: "warning" });
// The MapLibre adapter: its own entry, importing the core from the module beside it.
await build({ entryPoints: ["src/maplibre.ts"], bundle: true, format: "esm", target: "es2022", charset: "utf8", outfile: `${out}/maplibre.js`, logLevel: "warning",
  plugins: [{ name: "core", setup: (b) => b.onResolve({ filter: /^\.\/index\.js$/ }, () => ({ path: "./michiyuki.js", external: true })) }] });
execFileSync("npx", ["tsc", "-p", "tsconfig.build.json", "--outDir", `${out}/types`], { stdio: "inherit" });
