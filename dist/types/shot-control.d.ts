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
import { type PlaybackState } from "./shot-player.js";
import { type TileStatus } from "./tiles-status.js";
export declare const isShotControlEvent: (event: {
    target: unknown;
}) => boolean;
export declare class ShotControl implements IControl {
    private readonly root;
    private readonly text;
    /** A lamp before the text: green while the tour plays, amber while the host is busy (describePlayback). */
    private readonly lamp;
    private readonly label;
    private readonly bar;
    private readonly button;
    private readonly track;
    private readonly pause;
    private readonly rates;
    private readonly row;
    private readonly status;
    private playing;
    private readonly pathButton;
    private readonly tileRow;
    private readonly tileBar;
    private readonly tileCount;
    private tileStripes;
    private pathShown;
    /** Called when the path button is pressed, with whether the path is to be shown. The button appears once this is set (`setPath`). */
    onPath: (shown: boolean) => void;
    private paused;
    private stripes;
    /** Called when the button is pressed (Stop or Replay, as shown). */
    onButton: () => void;
    /** Called with the fraction of the tour [0, 1] when the bar is clicked or dragged while playing. */
    onSeek: (fraction: number) => void;
    /** Called with the playback rate chosen (the menu, or the pause button: 0 and back). */
    onRate: (rate: number) => void;
    /** The rate the menu shows (kept across plays). */
    rate: number;
    constructor();
    /** Shows the path button and its state. */
    setPath(shown: boolean): void;
    /** Shows what the tiles are doing: will waiting make the picture better? null: say nothing. */
    tiles(status: TileStatus | null): void;
    /** Shows a playback state. */
    show(state: PlaybackState): void;
    /**
     * Layout C (layout-c.ts): the buttons and the status as two parts, to be placed apart (controls on the left, status in the bottom);
     * the control is then not added to the map.
     */
    parts(): {
        controls: HTMLElement;
        display: HTMLElement;
    };
    onAdd(): HTMLElement;
    onRemove(): void;
}
