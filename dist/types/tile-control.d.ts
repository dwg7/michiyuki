/**
 * A small MapLibre control that shows what the map's tiles are doing: a thin bar (moving while tiles are on their way)
 * and their count — a tachometer for tiles. It answers the one question of `describeTiles` (tiles-status.ts): will
 * waiting make the picture better?
 *
 * The control knows nothing of tours: it is added to the map and lives as long as the map does, through whatever the
 * page does with tours. It sums two feeds that, by this division, never count the same tile twice:
 *
 * - the map's own sources, counted from the map's events (`watchTiles`, tile-watch.ts) — the default; and
 * - tiles the host loads itself, outside MapLibre's sources, which no event on the map can see: the host reports
 *   them through `tiles()`.
 *
 * A host that loads tiles itself and wants only its own numbers shown passes `watch: false`. This file is only the
 * DOM. The root is marked as the shot control's is (`data-shot-control`), so the player does not read a press on it
 * as manual input.
 */
import type { IControl, Map as MapLibreMap } from "maplibre-gl";
import { type TileStatus } from "./tiles-status.js";
export interface TileControlOptions {
    /**
     * Count the map's sources from its events (default true). False: the host loads tiles itself and reports them
     * through `tiles()`; only its numbers are shown.
     */
    watch?: boolean;
}
export declare class TileControl implements IControl {
    private readonly root;
    private readonly bar;
    private readonly count;
    private readonly watch;
    private unwatch;
    private watched;
    private reported;
    private stripes;
    constructor(options?: TileControlOptions);
    /** Shows the host's own tiles (loaded outside the map's sources); null: the host has nothing more to say. */
    tiles(status: TileStatus | null): void;
    private render;
    onAdd(map: MapLibreMap): HTMLElement;
    onRemove(): void;
}
