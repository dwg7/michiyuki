/**
 * A small MapLibre control that shows what the shot player is doing (playing, finished, stopped by input) with a
 * progress bar and the usual signs instead of words (hfu, 2026-12-06): ▶ play, ■ stop, ↻ again (from the first shot).
 * While playing, the bar seeks (click or drag), a pause button holds the camera, and a menu sets the playback rate
 * (negative: backward); the rate chosen is kept for the next play.
 * The signs carry their words for assistive technology and on hover. While a tour is in play the line shows only its time; the full
 * line of `describePlayback` (shot-player.ts) is its hover text. This file is only the DOM. Clicks on it are not "manual
 * input" for the player: the element carries `data-shot-control`, and `isShotControlEvent` tells the player to ignore them.
 */
import type { IControl } from "maplibre-gl";
import { describePlayback, PLAYBACK_RATES, type PlaybackState } from "./shot-player.js";
import { describeTiles, type TileStatus } from "./tiles-status.js";

/** The signs, drawn (not characters: some systems draw ▶ and ⏸ as emoji). Paths in a 12 x 12 box. */
const SIGNS = {
  "Play tour": "M3 1.5v9l7.5-4.5z",
  Stop: "M2 2h8v8H2z",
  Replay: "M6 1.5a4.5 4.5 0 1 0 4.5 4.5H9a3 3 0 1 1-3-3v2l3.5-2.75L6 -0.5z",
  Pause: "M2.5 2h2.5v8H2.5zM7 2h2.5v8H7z",
  Resume: "M3 1.5v9l7.5-4.5z",
} as const;
function sign(button: HTMLButtonElement, name: keyof typeof SIGNS): void {
  if (button.dataset.sign === name) return; // called every frame
  button.dataset.sign = name;
  button.title = name;
  button.setAttribute("aria-label", name);
  button.innerHTML = `<svg viewBox="0 -1 12 13" width="12" height="13" aria-hidden="true" style="display:block;fill:currentColor"><path d="${SIGNS[name]}"/></svg>`;
}

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const isShotControlEvent = (event: { target: unknown }): boolean =>
  event.target instanceof Element && event.target.closest("[data-shot-control]") !== null;

export class ShotControl implements IControl {
  private readonly root = document.createElement("div");
  private readonly text = document.createElement("div");
  /** A lamp before the text: green while the tour plays, amber while the host is busy (describePlayback). */
  private readonly lamp = document.createElement("span");
  private readonly label = document.createElement("span");
  private readonly bar = document.createElement("div");
  private readonly button = document.createElement("button");
  private readonly track = document.createElement("div");
  private readonly pause = document.createElement("button");
  private readonly rates = document.createElement("select");
  private readonly row = document.createElement("div");
  private readonly status = document.createElement("div");
  private playing = false;
  private readonly pathButton = document.createElement("button");
  private readonly tileRow = document.createElement("div");
  private readonly tileBar = document.createElement("div");
  private readonly tileCount = document.createElement("span");
  private tileStripes: Animation | undefined;
  private pathShown = false;
  /** Called when the path button is pressed, with whether the path is to be shown. The button appears once this is set (`setPath`). */
  onPath: (shown: boolean) => void = () => {};
  private paused = false;
  private stripes: Animation | undefined;
  /** Called when the button is pressed (Stop or Replay, as shown). */
  onButton: () => void = () => {};
  /** Called with the fraction of the tour [0, 1] when the bar is clicked or dragged while playing. */
  onSeek: (fraction: number) => void = () => {};
  /** Called with the playback rate chosen (the menu, or the pause button: 0 and back). */
  onRate: (rate: number) => void = () => {};
  /** The rate the menu shows (kept across plays). */
  rate = 1;

  constructor() {
    this.root.className = "maplibregl-ctrl maplibregl-ctrl-group";
    this.root.dataset.shotControl = "1";
    Object.assign(this.root.style, { padding: "6px 8px", font: "12px/1.4 system-ui, sans-serif", width: "200px", background: "rgba(255,255,255,0.92)" });
    const track = this.track;
    Object.assign(track.style, { height: "10px", background: "var(--ui-track, #ddd)", margin: "4px 0", borderRadius: "3px", overflow: "hidden", touchAction: "none" });
    Object.assign(this.bar.style, { height: "100%", width: "0%", background: "#2a6fdb", pointerEvents: "none" });
    track.append(this.bar);
    // Seeking: a click or a drag on the bar while playing.
    const seekAt = (e: PointerEvent): void => {
      const r = track.getBoundingClientRect();
      if (r.width > 0) this.onSeek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
    };
    track.addEventListener("pointerdown", (e) => {
      if (!this.playing) return;
      track.setPointerCapture(e.pointerId);
      seekAt(e);
      const move = (m: PointerEvent): void => seekAt(m);
      const up = (): void => { track.removeEventListener("pointermove", move); track.removeEventListener("pointerup", up); track.removeEventListener("pointercancel", up); };
      track.addEventListener("pointermove", move);
      track.addEventListener("pointerup", up);
      track.addEventListener("pointercancel", up);
    });
    // Pause holds the camera (rate 0); pressing it again plays at the menu's rate.
    Object.assign(this.pause.style, { width: "auto", height: "auto", padding: "5px 9px", font: "inherit", cursor: "pointer", marginLeft: "6px" });
    this.pause.type = "button";
    sign(this.pause, "Pause");
    this.pause.addEventListener("click", () => {
      this.paused = !this.paused;
      sign(this.pause, this.paused ? "Resume" : "Pause");
      this.onRate(this.paused ? 0 : this.rate);
    });
    Object.assign(this.rates.style, { font: "inherit", marginLeft: "6px" });
    this.rates.title = "Playback rate (negative: backward)";
    for (const r of PLAYBACK_RATES) {
      const o = document.createElement("option");
      o.value = String(r);
      o.textContent = r < 0 ? `◀◀ ${-r}×` : `${r}×`;
      this.rates.append(o);
    }
    this.rates.value = "1";
    this.rates.addEventListener("change", () => {
      this.rate = Number(this.rates.value);
      this.paused = false;
      sign(this.pause, "Pause");
      this.onRate(this.rate);
    });
    Object.assign(this.button.style, { width: "auto", height: "auto", padding: "5px 11px", font: "inherit", cursor: "pointer" });
    this.button.type = "button";
    this.button.addEventListener("click", () => this.onButton());
    Object.assign(this.lamp.style, { display: "inline-block", width: "9px", height: "9px", borderRadius: "50%", marginRight: "6px", verticalAlign: "baseline" });
    this.lamp.setAttribute("aria-hidden", "true");
    this.text.append(this.lamp, this.label);
    const row = this.row;
    Object.assign(row.style, { display: "flex", alignItems: "center" });
    // The path to be traveled: two rails and ties.
    Object.assign(this.pathButton.style, { width: "auto", height: "auto", padding: "5px 9px", font: "inherit", cursor: "pointer", marginLeft: "6px", display: "none" });
    this.pathButton.type = "button";
    this.pathButton.innerHTML = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" style="display:block;fill:none;stroke:currentColor;stroke-width:1.4"><path d="M3.5 0 1 12M8.5 0 11 12M2.9 3h6.2M2.2 6.5h7.6M1.5 10h9"/></svg>';
    this.pathButton.addEventListener("click", () => { this.setPath(!this.pathShown); this.onPath(this.pathShown); });
    row.append(this.button, this.pause, this.rates, this.pathButton);
    // The tiles: a thin bar (moving while tiles are on their way) and their count; hidden until the host reports.
    Object.assign(this.tileRow.style, { display: "none", alignItems: "center", gap: "6px", marginTop: "5px" });
    Object.assign(this.tileBar.style, { flex: "1", height: "4px", borderRadius: "2px" });
    this.tileCount.style.whiteSpace = "nowrap";
    this.tileRow.append(this.tileBar, this.tileCount);
    this.status.append(this.text, track);
    this.root.append(this.status, row, this.tileRow);
    this.status.dataset.shotControl = "1";
    this.show({ kind: "loading" });
  }

  /** Shows the path button and its state. */
  setPath(shown: boolean): void {
    this.pathShown = shown;
    this.pathButton.style.display = "inline-block";
    this.pathButton.setAttribute("aria-pressed", String(shown));
    this.pathButton.title = shown ? "Hide the path" : "Show the path";
    this.pathButton.setAttribute("aria-label", this.pathButton.title);
    this.pathButton.style.background = shown ? "#ffd9ad" : "";
  }

  /** Shows what the tiles are doing: will waiting make the picture better? null: say nothing. */
  tiles(status: TileStatus | null): void {
    if (!status) { this.tileRow.style.display = "none"; return; }
    const d = describeTiles(status);
    this.tileRow.style.display = "flex";
    this.tileRow.title = d.title;
    this.tileRow.setAttribute("aria-label", d.title);
    const text = `▦ ${d.waiting}${d.failed ? ` ⚠ ${d.failed}` : ""}${d.capped ? " ▤" : ""}`;
    if (this.tileCount.textContent !== text) this.tileCount.textContent = text;
    if (this.tileRow.dataset.improving === String(d.improving)) return; // the stripes keep running
    this.tileRow.dataset.improving = String(d.improving);
    this.tileStripes?.cancel();
    this.tileStripes = undefined;
    Object.assign(this.tileBar.style, d.improving
      ? { background: "repeating-linear-gradient(-45deg, #f5a524 0 7px, #f9c04f 7px 14px)", backgroundSize: "20px 100%" }
      : { background: "#8aa0b8", backgroundSize: "auto" });
    if (d.improving) this.tileStripes = this.tileBar.animate?.([{ backgroundPosition: "0 0" }, { backgroundPosition: "20px 0" }], { duration: 600, iterations: Infinity });
  }

  /** Shows a playback state. */
  show(state: PlaybackState): void {
    const d = describePlayback(state);
    const time = state.kind === "playing" || state.kind === "user" || state.kind === "stopped" ? `${clock(state.time)} / ${clock(state.duration)}`
      : state.kind === "ready" || state.kind === "done" ? clock(state.duration) : undefined;
    this.label.textContent = time ?? d.text;
    this.text.title = time === undefined ? "" : d.text;
    this.lamp.hidden = d.lamp === undefined;
    this.lamp.style.display = d.lamp === undefined ? "none" : "inline-block"; // the inline display would beat `hidden`
    // Busy is amber, not red (hfu, 2026-11-29: work in progress, please wait; not an error), with moving stripes in the bar while the
    // host gives no progress of its own.
    const amber = d.lamp === "amber";
    this.lamp.style.background = amber ? "#f5a524" : "#2fa84f";
    this.lamp.style.boxShadow = amber ? "0 0 6px #f5a524" : "none";
    this.root.title = state.kind === "host" ? state.title ?? "" : "";
    const striped = state.kind === "host" && state.busy === true && state.progress === undefined;
    this.stripes?.cancel();
    this.stripes = undefined;
    Object.assign(this.bar.style, striped
      ? { width: "100%", background: "repeating-linear-gradient(-45deg, #f5a524 0 7px, #f9c04f 7px 14px)", backgroundSize: "20px 100%" }
      : { width: `${Math.round(Math.min(1, Math.max(0, d.progress)) * 100)}%`, background: amber ? "#f5a524" : "#2a6fdb" });
    // Animated here, so the control needs no keyframes from the page.
    if (striped) this.stripes = this.bar.animate?.([{ backgroundPosition: "0 0" }, { backgroundPosition: "20px 0" }], { duration: 600, iterations: Infinity });
    this.button.hidden = d.button === undefined;
    this.button.style.display = d.button === undefined ? "none" : "inline-block";
    if (d.button) sign(this.button, d.button);
    const wasPlaying = this.playing;
    this.playing = state.kind === "playing";
    // MapLibre's control CSS shows every button (display: block), so `hidden` alone does not hide them.
    this.pause.style.display = this.playing ? "inline-block" : "none";
    if (this.playing && !wasPlaying) { this.paused = false; sign(this.pause, "Pause"); }
    this.rates.hidden = state.kind === "loading" || state.kind === "error" || state.kind === "host";
    this.track.style.cursor = this.playing ? "pointer" : "default";
    this.track.title = this.playing ? "Click or drag to move along the tour" : "";
  }

  /**
   * Layout C (layout-c.ts): the buttons and the status as two parts, to be placed apart (controls on the left, status in the bottom);
   * the control is then not added to the map.
   */
  parts(): { controls: HTMLElement; display: HTMLElement } {
    this.root.style.width = "auto";
    this.root.dataset.shotControl = "1";
    this.row.dataset.shotControl = "1";
    this.status.dataset.shotControl = "1";
    this.row.style.flexWrap = "wrap";
    this.row.style.gap = "6px";
    this.status.append(this.tileRow);
    return { controls: this.row, display: this.status };
  }

  onAdd(): HTMLElement { return this.root; }
  onRemove(): void { this.root.remove(); }
}
