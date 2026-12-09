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
export declare function describeTiles(status: TileStatus): TileDescription;
