// Terrarium elevation tiles for the command line. PNG (8-bit RGB or RGBA, not interlaced) is decoded here; WebP, which most elevation
// tile servers send, by the optional dependency @jsquash/webp (WebAssembly, no native build): installed with the package unless
// it could not be. A tile must be lossless: a lossy one changes the heights. Tiles are read as data only.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";

let webp;
/** The WebP decoder, loaded on first use. */
async function webpDecoder() {
  if (webp) return webp;
  let decode, init;
  try { ({ default: decode, init } = await import("@jsquash/webp/decode.js")); }
  catch { throw new Error("WebP elevation tiles need the optional dependency @jsquash/webp (npm install @jsquash/webp)"); }
  // The decoder builds an ImageData; Node has none.
  globalThis.ImageData ??= class { constructor(data, width, height) { this.data = data; this.width = width; this.height = height; } };
  const wasm = await readFile(fileURLToPath(import.meta.resolve("@jsquash/webp/codec/dec/webp_dec.wasm")));
  await init(await WebAssembly.compile(wasm));
  return (webp = decode);
}

/** A Terrarium tile (PNG or WebP) as { size, h }: metres, row by row from the north-west. */
export async function decodeTerrarium(bytes) {
  const b = Buffer.from(bytes);
  if (b.length >= 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") {
    const image = await (await webpDecoder())(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    if (image.width !== image.height || image.width < 1 || image.width > 4096) throw new Error("the elevation tile must be a square image of at most 4096 pixels");
    const h = new Float32Array(image.width * image.height);
    for (let i = 0; i < h.length; i++) h[i] = image.data[i * 4] * 256 + image.data[i * 4 + 1] + image.data[i * 4 + 2] / 256 - 32768;
    return { size: image.width, h };
  }
  if (b.length < 8 || b.readUInt32BE(0) !== 0x89504e47) throw new Error("the elevation tile is neither PNG nor WebP");
  let width = 0, height = 0, channels = 0;
  const data = [];
  for (let at = 8; at + 8 <= b.length; ) {
    const length = b.readUInt32BE(at), type = b.toString("latin1", at + 4, at + 8), body = b.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") {
      width = body.readUInt32BE(0); height = body.readUInt32BE(4);
      if (body[8] !== 8 || (body[9] !== 2 && body[9] !== 6) || body[12] !== 0) throw new Error("the elevation PNG must be 8-bit RGB or RGBA, not interlaced");
      channels = body[9] === 2 ? 3 : 4;
    } else if (type === "IDAT") data.push(body);
    else if (type === "IEND") break;
    at += 12 + length;
  }
  if (!channels || width !== height || width < 1 || width > 4096) throw new Error("the elevation tile must be a square PNG of at most 4096 pixels");
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(data), { maxOutputLength: (stride + 1) * height });
  if (raw.length !== (stride + 1) * height) throw new Error("the elevation PNG is truncated");
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    if (filter > 4) throw new Error("the elevation PNG has an unknown row filter");
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? out[y * stride + x - channels] : 0;
      const up = y ? out[(y - 1) * stride + x] : 0;
      const corner = y && x >= channels ? out[(y - 1) * stride + x - channels] : 0;
      let p = 0;
      if (filter === 1) p = left;
      else if (filter === 2) p = up;
      else if (filter === 3) p = (left + up) >> 1;
      else if (filter === 4) {
        const q = left + up - corner, a = Math.abs(q - left), c = Math.abs(q - up), d = Math.abs(q - corner);
        p = a <= c && a <= d ? left : c <= d ? up : corner;
      }
      out[y * stride + x] = (raw[y * (stride + 1) + 1 + x] + p) & 255;
    }
  }
  const h = new Float32Array(width * height);
  for (let i = 0; i < h.length; i++) h[i] = out[i * channels] * 256 + out[i * channels + 1] + out[i * channels + 2] / 256 - 32768;
  return { size: width, h };
}

/**
 * The ground from `{z}/{x}/{y}` tiles (an http(s) address or a file path), read bilinearly at one zoom. `ground` is synchronous and
 * answers null for a tile not read yet, remembering it; `fetchWanted` reads those, so the caller repeats until nothing is wanted.
 */
export function demGround({ template, zoom, shift = 0, cache }) {
  const tiles = new Map(), wanted = new Set();
  const ground = (lng, lat) => {
    const n = 2 ** zoom;
    const fx = ((lng + 180) / 360) * n, fy = ((1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2) * n;
    const tx = Math.floor(fx), ty = Math.floor(fy), key = `${tx}/${ty}`;
    const t = tiles.get(key);
    if (t === undefined) { wanted.add(key); return null; }
    if (t === null) return null;
    const s = t.size;
    const x = Math.min(s - 1, Math.max(0, (fx - tx) * s - 0.5)), y = Math.min(s - 1, Math.max(0, (fy - ty) * s - 0.5));
    const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(s - 1, x0 + 1), y1 = Math.min(s - 1, y0 + 1), u = x - x0, v = y - y0;
    const at = (xx, yy) => t.h[yy * s + xx];
    return (at(x0, y0) * (1 - u) + at(x1, y0) * u) * (1 - v) + (at(x0, y1) * (1 - u) + at(x1, y1) * u) * v - shift;
  };
  const read = async (key) => {
    const [x, y] = key.split("/");
    const address = template.replace("{z}", String(zoom)).replace("{x}", x).replace("{y}", y);
    if (!/^https?:/.test(address)) return existsSync(address) ? readFileSync(address) : null;
    const kept = cache ? join(cache, createHash("sha256").update(address).digest("hex")) : null;
    if (kept && existsSync(kept)) return readFileSync(kept);
    const response = await fetch(address, { headers: { "user-agent": "michiyuki-compile" } });
    if (response.status === 404 || response.status === 204) return null;
    if (!response.ok) throw new Error(`${address}: HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (kept) { mkdirSync(dirname(kept), { recursive: true }); writeFileSync(kept, bytes); }
    return bytes;
  };
  return {
    ground,
    /** Reads the tiles asked for since the last call; false when there were none. */
    async fetchWanted() {
      const keys = [...wanted];
      wanted.clear();
      for (let i = 0; i < keys.length; i += 8) await Promise.all(keys.slice(i, i + 8).map(async (key) => {
        const bytes = await read(key);
        tiles.set(key, bytes ? await decodeTerrarium(bytes) : null);
      }));
      return keys.length > 0;
    },
    missing: () => [...tiles.values()].filter((t) => t === null).length,
  };
}
