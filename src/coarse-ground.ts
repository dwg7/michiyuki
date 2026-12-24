/**
 * The ground for a tour built in the page. A map's terrain holds only what the present view loaded and answers 0 elsewhere, so a path
 * across a country cannot be laid over it. This fetches a few coarse elevation tiles along the path's line first and answers from them,
 * apart from the map: a height where a tile was read, null where none was (never 0 for "not known").
 *
 * Coarse tiles smooth the peaks: at zoom 8 a pixel is a few hundred metres. For flight well above the ground, not for a street.
 */
export interface CoarseGroundOptions {
  /** The elevation tiles' address with `{z}`, `{x}` and `{y}`. */
  tiles: string;
  /** How the heights are written in the pixels (default "terrarium"). The tiles must be lossless. */
  encoding?: "terrarium" | "mapbox";
  /** The zooms the tiles exist at (default 0 to 12). */
  minzoom?: number;
  maxzoom?: number;
  /** At most this many tiles; the zoom is the finest that keeps to it (default 15). */
  maxTiles?: number;
  /** How far aside of the line the ground is wanted, metres (default 10,000). */
  margin_m?: number;
  /** Fetches a tile's bytes (default `fetch`; an answer that is not OK is a failure). */
  load?: (url: string) => Promise<ArrayBuffer>;
  /** Reads the bytes into RGBA pixels, `size` a side (default: the browser's image decoder). */
  decode?: (bytes: ArrayBuffer) => Promise<{ size: number; data: ArrayLike<number> }>;
}
export interface CoarseGround {
  /** Metres above sea level; null where no tile was read. */
  ground: (lng: number, lat: number) => number | null;
  zoom: number;
  /** Tiles asked for, `z/x/y`, and those that could not be fetched or read. */
  asked: string[];
  missing: string[];
}

const DEG = Math.PI / 180, M_PER_DEG = 40075016.68557849 / 360;
/** Where a point is among the tiles of a zoom, in tiles from the north-west. */
const among = (lng: number, lat: number, z: number): [number, number] => {
  const n = 2 ** z, l = Math.min(85.05, Math.max(-85.05, lat)) * DEG;
  return [((((lng + 180) / 360) % 1) + 1) % 1 * n, Math.min(n - 1e-9, Math.max(0, ((1 - Math.log(Math.tan(l) + 1 / Math.cos(l)) / Math.PI) / 2) * n))];
};

/** The tiles of zoom `z` within `margin_m` of a line, as `z/x/y`. */
export function tilesAlong(line: ReadonlyArray<readonly number[]>, z: number, margin_m: number): string[] {
  const keys = new Set<string>();
  const add = (lng: number, lat: number): void => {
    const dLat = margin_m / M_PER_DEG, dLng = dLat / Math.max(0.05, Math.cos(lat * DEG));
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const [x, y] = among(lng + i * dLng, lat + j * dLat, z); keys.add(`${z}/${Math.floor(x)}/${Math.floor(y)}`); }
  };
  line.forEach((b, k) => {
    const a = line[Math.max(0, k - 1)]!, [ax, ay] = among(a[0]!, a[1]!, z), [bx, by] = among(b[0]!, b[1]!, z);
    // Points a quarter of a tile (or of the margin) apart, so no tile the line crosses is stepped over.
    const tile = (360 / 2 ** z) * M_PER_DEG * Math.cos(b[1]! * DEG), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 4 * Math.max(1, Math.min(8, tile / Math.max(1, 4 * margin_m)))));
    for (let i = 1; i <= n; i++) add(a[0]! + ((b[0]! - a[0]!) * i) / n, a[1]! + ((b[1]! - a[1]!) * i) / n);
  });
  return [...keys];
}

async function loadTile(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.arrayBuffer();
}
async function decodeImage(bytes: ArrayBuffer): Promise<{ size: number; data: ArrayLike<number> }> {
  // The pixels as they were written: no color conversion, or the heights would change.
  const image = await createImageBitmap(new Blob([bytes]), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const g = new OffscreenCanvas(image.width, image.height).getContext("2d", { willReadFrequently: true })!;
  g.drawImage(image, 0, 0);
  return { size: image.width, data: g.getImageData(0, 0, image.width, image.height).data };
}

/** Fetches the coarse ground along a line (`[lng, lat]` points). A tile that fails is in `missing`, and the ground there is null. */
export async function coarseGround(line: ReadonlyArray<readonly number[]>, o: CoarseGroundOptions): Promise<CoarseGround> {
  const { minzoom = 0, maxzoom = 12, maxTiles = 15, margin_m = 10_000, load = loadTile, decode = decodeImage } = o;
  if (!line.length) throw new Error("coarseGround: the line has no points");
  let zoom = minzoom, asked = tilesAlong(line, zoom, margin_m);
  while (zoom < maxzoom) { const finer = tilesAlong(line, zoom + 1, margin_m); if (finer.length > maxTiles) break; zoom++; asked = finer; }
  const read = new Map<string, { size: number; h: Float32Array }>(), missing: string[] = [];
  await Promise.all(asked.map(async (key) => {
    try {
      const [z, x, y] = key.split("/") as [string, string, string];
      const { size, data } = await decode(await load(o.tiles.replace("{z}", z).replace("{x}", x).replace("{y}", y)));
      if (!(size > 0) || data.length !== size * size * 4) throw new Error("not a square image");
      const h = new Float32Array(size * size);
      for (let i = 0; i < h.length; i++) {
        const r = data[4 * i]!, g = data[4 * i + 1]!, b = data[4 * i + 2]!;
        h[i] = o.encoding === "mapbox" ? (r * 65536 + g * 256 + b) / 10 - 10000 : r * 256 + g + b / 256 - 32768;
      }
      read.set(key, { size, h });
    } catch { missing.push(key); }
  }));
  const ground = (lng: number, lat: number): number | null => {
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
    const [x, y] = among(lng, lat, zoom), tile = read.get(`${zoom}/${Math.floor(x)}/${Math.floor(y)}`);
    if (!tile) return null;
    const { size, h } = tile, last = size - 1;
    const px = Math.min(last, Math.max(0, (x % 1) * size - 0.5)), py = Math.min(last, Math.max(0, (y % 1) * size - 0.5));
    const i = Math.min(Math.max(0, last - 1), Math.floor(px)), j = Math.min(Math.max(0, last - 1), Math.floor(py)), f = px - i, g = py - j;
    const at = (a: number, b: number): number => h[Math.min(last, b) * size + Math.min(last, a)]!;
    return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
  };
  return { ground, zoom, asked, missing };
}
