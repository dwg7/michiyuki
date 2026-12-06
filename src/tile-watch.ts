/**
 * The tiles of a MapLibre map's sources on their way and failed, counted from its public events (`dataloading`, `data`, `dataabort`,
 * `error`, each with the tile). A tile that does not exist (404) fires none of the last three, so the tiles' own states are read too.
 */
import type { Map as MapLibreMap } from "maplibre-gl";

import type { TileStatus } from "./index.js";

type TileEvent = { tile?: { state?: string } };

export function watchTiles(map: MapLibreMap, report: (status: TileStatus) => void): () => void {
  const pending = new Set<object>();
  let failed = 0, said = "";
  const say = (): void => {
    for (const tile of pending as Set<{ state?: string }>) {
      if (tile.state === "errored") { pending.delete(tile); failed++; } else if (tile.state === "loaded" || tile.state === "unloaded") pending.delete(tile);
    }
    const key = `${pending.size} ${failed}`;
    if (key !== said) { said = key; report({ waiting: pending.size, failed }); }
  };
  const handlers: Record<string, (event: TileEvent) => void> = {
    dataloading: (e) => { if (e.tile) { pending.add(e.tile); say(); } },
    data: (e) => { if (e.tile) { pending.delete(e.tile); say(); } },
    dataabort: (e) => { if (e.tile) { pending.delete(e.tile); say(); } },
    error: (e) => { if (e.tile) { pending.delete(e.tile); failed++; say(); } },
    render: () => { if (pending.size > 0) say(); },
    idle: () => say(),
  };
  const events = map as unknown as { on(type: string, listener: (event: TileEvent) => void): void; off(type: string, listener: (event: TileEvent) => void): void };
  for (const [type, listener] of Object.entries(handlers)) events.on(type, listener);
  say();
  return () => { for (const [type, listener] of Object.entries(handlers)) events.off(type, listener); };
}
