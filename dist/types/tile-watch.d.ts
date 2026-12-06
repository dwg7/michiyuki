/**
 * The tiles of a MapLibre map's sources on their way and failed, counted from its public events (`dataloading`, `data`, `dataabort`,
 * `error`, each with the tile). A tile that does not exist (404) fires none of the last three, so the tiles' own states are read too.
 */
import type { Map as MapLibreMap } from "maplibre-gl";
import type { TileStatus } from "./index.js";
export declare function watchTiles(map: MapLibreMap, report: (status: TileStatus) => void): () => void;
