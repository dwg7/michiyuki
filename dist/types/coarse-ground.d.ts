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
    decode?: (bytes: ArrayBuffer) => Promise<{
        size: number;
        data: ArrayLike<number>;
    }>;
}
export interface CoarseGround {
    /** Metres above sea level; null where no tile was read. */
    ground: (lng: number, lat: number) => number | null;
    zoom: number;
    /** Tiles asked for, `z/x/y`, and those that could not be fetched or read. */
    asked: string[];
    missing: string[];
}
/** The tiles of zoom `z` within `margin_m` of a line, as `z/x/y`. */
export declare function tilesAlong(line: ReadonlyArray<readonly number[]>, z: number, margin_m: number): string[];
/** Fetches the coarse ground along a line (`[lng, lat]` points). A tile that fails is in `missing`, and the ground there is null. */
export declare function coarseGround(line: ReadonlyArray<readonly number[]>, o: CoarseGroundOptions): Promise<CoarseGround>;
