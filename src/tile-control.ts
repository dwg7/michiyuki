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
import { describeTiles, type TileStatus } from "./tiles-status.js";
import { watchTiles } from "./tile-watch.js";

export interface TileControlOptions {
  /**
   * Count the map's sources from its events (default true). False: the host loads tiles itself and reports them
   * through `tiles()`; only its numbers are shown.
   */
  watch?: boolean;
}

export class TileControl implements IControl {
  private readonly root = document.createElement("div");
  private readonly bar = document.createElement("div");
  private readonly count = document.createElement("span");
  private readonly watch: boolean;
  private unwatch: (() => void) | null = null;
  private watched: TileStatus | null = null;
  private reported: TileStatus | null = null;
  private stripes: Animation | undefined;

  constructor(options: TileControlOptions = {}) {
    this.watch = options.watch !== false;
    this.root.className = "maplibregl-ctrl maplibregl-ctrl-group";
    this.root.dataset.shotControl = "1";
    Object.assign(this.root.style, { padding: "6px 8px", font: "12px/1.4 system-ui, sans-serif", width: "200px", background: "rgba(255,255,255,0.92)", display: "none" });
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", alignItems: "center", gap: "6px" });
    Object.assign(this.bar.style, { flex: "1", height: "4px", borderRadius: "2px" });
    this.count.style.whiteSpace = "nowrap";
    row.append(this.bar, this.count);
    this.root.append(row);
  }

  /** Shows the host's own tiles (loaded outside the map's sources); null: the host has nothing more to say. */
  tiles(status: TileStatus | null): void {
    this.reported = status;
    this.render();
  }

  private render(): void {
    if (!this.watched && !this.reported) { this.root.style.display = "none"; return; }
    const d = describeTiles({
      waiting: (this.watched?.waiting ?? 0) + (this.reported?.waiting ?? 0),
      failed: (this.watched?.failed ?? 0) + (this.reported?.failed ?? 0),
    });
    this.root.style.display = "block";
    this.root.title = d.title;
    this.root.setAttribute("aria-label", d.title);
    const text = `▦ ${d.waiting}${d.failed ? ` ⚠ ${d.failed}` : ""}`;
    if (this.count.textContent !== text) this.count.textContent = text;
    if (this.root.dataset.improving === String(d.improving)) return; // the stripes keep running
    this.root.dataset.improving = String(d.improving);
    this.stripes?.cancel();
    this.stripes = undefined;
    Object.assign(this.bar.style, d.improving
      ? { background: "repeating-linear-gradient(-45deg, #f5a524 0 7px, #f9c04f 7px 14px)", backgroundSize: "20px 100%" }
      : { background: "#8aa0b8", backgroundSize: "auto" });
    // Animated here, so the control needs no keyframes from the page.
    if (d.improving) this.stripes = this.bar.animate?.([{ backgroundPosition: "0 0" }, { backgroundPosition: "20px 0" }], { duration: 600, iterations: Infinity });
  }

  onAdd(map: MapLibreMap): HTMLElement {
    if (this.watch) this.unwatch = watchTiles(map, (status) => { this.watched = status; this.render(); });
    return this.root;
  }

  onRemove(): void {
    this.unwatch?.();
    this.unwatch = null;
    this.stripes?.cancel();
    this.root.remove();
  }
}
