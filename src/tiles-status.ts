/**
 * What the tile control says about tiles. The one thing a viewer needs to know is whether waiting will make the picture better
 * (hfu, 2026-12-06, after the Tiles panel of dwg7/dorayaki): tiles on their way will; tiles that failed will not.
 */
export interface TileStatus {
  /** Tiles on their way. */
  waiting: number;
  /** Tiles that failed: waiting does not bring them. */
  failed?: number;
}

export interface TileDescription {
  /** True while waiting will improve the picture. */
  improving: boolean;
  /** The waiting count, and the failed one if any. */
  waiting: number;
  failed: number;
  /** The same in words (the sign's hover text and label). */
  title: string;
}

export function describeTiles(status: TileStatus): TileDescription {
  const count = (n: number | undefined): number => (n !== undefined && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
  const waiting = count(status.waiting), failed = count(status.failed);
  const tiles = (n: number): string => `${n} ${n === 1 ? "tile" : "tiles"}`;
  const words = [waiting > 0 ? `${tiles(waiting)} loading: waiting will make the picture better` : "Nothing loading: waiting will not change the picture"];
  if (failed > 0) words.push(`${tiles(failed)} failed`);
  return { improving: waiting > 0, waiting, failed, title: words.join(" · ") };
}
