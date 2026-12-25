# michiyuki

A camera over a map. A tour is written either as a **director plan** (subjects, and beats framed in screen terms: "fill 0.8 of the
screen from the north") or as a **shot script** (look-at points and cameras in meters and degrees). Both are JSON, with schemas. A plan
compiles into a shot script; a shot script is a camera as a function of time, which can be checked before it plays and played on a
[MapLibre GL JS](https://maplibre.org/) map.

Version 0.x: an experiment, not a standard. Names and files may change; changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Use on a MapLibre map

No npm publication yet; install from GitHub. The plain line tracks `main`, which moves fast in 0.x; pin a tag when you need a fixed version. (The lines below are on `main`; they come with the next tag.)

```sh
npm install github:dwg7/michiyuki          # latest on main
npm install github:dwg7/michiyuki#v0.9.0   # pinned tag
```

```js
import { attachTour } from "michiyuki/maplibre";

const tour = await attachTour(map, { url: "./shots/muroran.json" });
tour.play();
```

`attachTour` adds a control (play, stop, seek, pause, rate), takes the viewport from the map and the ground from its terrain.
`tour.warnings` says what the page should know before trusting the camera.

The control's rail button (or `path: true`) lays the tour's path in the map, bright ahead of the camera and dim behind.

The tiles have a control of their own, `TileControl`: a tachometer that answers one question, whether waiting will make the picture
better — `▦ 6` and moving stripes while tiles are on their way, `⚠` for tiles that failed. It belongs to the map, not to a tour:
`map.addControl(new TileControl())` counts the map's sources from its events and stays while tours come and go. A host that loads
tiles itself, outside the map's sources, reports them through the control's `tiles({ waiting, failed })`; the two counts are added,
and with `watch: false` only the host's own numbers are shown.

**Compile ahead of time.** This is the recommended path: the heights come from an elevation model, and what was checked travels with
the script (`_check`).

```sh
npx michiyuki compile plan.json -o shots.json --dem "https://example.com/{z}/{x}/{y}.png" --dem-zoom 14
```

The elevation tiles are Terrarium, PNG or lossless WebP (WebP by the optional dependency `@jsquash/webp`, installed with the package unless it cannot be). Without `--dem` the heights are not set and the output says what was not
checked. A plan's standing subjects need `structure.top_m` here.

A director plan can also be given to `attachTour`, to try things out. A page's terrain holds only what the current view loaded, and
MapLibre answers 0 where it has not, so the heights that could not be vouched for are counted in `tour.terrain` and reported in
`tour.warnings`; `tour.recompile()` compiles again once the map is idle.

A street-level drive (a camera a few metres up, looking some 10 m ahead) needs a zoom of about 23: create the map with
`maxZoom: 24`, since MapLibre's default (22) clamps the zoom silently and leaves the camera farther back than planned. For its
corners to be slowed, give the track `motion.window_m` of a few metres (see the shot script schema).

MapLibre GL JS 6.16 or later is typed and tested. Older versions are neither supported nor tested.

For a long flight laid in the page, get the ground first and the tiles before they are wanted:

```js
import { compileTour, playShots } from "michiyuki";
import { coarseGround, tourTiles } from "michiyuki/maplibre";

const { ground, missing } = await coarseGround(line, { tiles: "https://…/{z}/{x}/{y}.png" }); // null where a tile was not had
const tour = compileTour(plan, { viewport, world: { ground, isSea } });
for (const { source, z, x, y, at } of tourTiles(map, tour)) { /* fetch it before second `at`, in your own way */ }
playShots(map, tour.script, { groundAt: ground });
```

A map asks for the tiles of its first view as soon as it has its sources. If the path is not known yet, start the map without them and
add them when it is.

## Use the core

```js
import { compileTour, playShots } from "michiyuki";

const tour = compileTour(planOrShotScript, { viewport: { width: 1280, height: 800 }, world: { ground } });
tour.duration;          // seconds
tour.sample(12);        // the camera at second 12
tour.check();           // turning, ground and data edge; speed, acceleration and jerk if you give limits; what could not be checked is in notChecked
playShots(map, tour.script, { groundAt: ground });
```

Everything about the world (`ground`, `isSea`, `top`, `hasData`) is an optional function. A check that cannot be made is reported as not
made, never as passed. The core imports nothing at run time (MapLibre appears only in its types); a page can take `dist/michiyuki.js`
alone, or `dist/maplibre.js` beside it.

| Path | What |
| --- | --- |
| `src/` | the camera; `index.ts` is the entry point |
| `schema/` | JSON Schemas (draft 2020-12) of the shot script and the director plan |
| `dist/` | two ES modules (the core, the MapLibre adapter) and their types, committed at each tag |
| `cli/` | `michiyuki compile` |
| `examples/` | a page that plays tours of Muroran over a public basemap, with the adapter; `path.html` draws a tour's tracks |
| `documents/acceptance.md` | what every release must pass, and how to check your own tours against a new version |
| `documents/camera-api.md` | where the API comes from |

## Develop

Node.js 22 or later.

```sh
npm install
```

```sh
npm run typecheck && npm test
```

```sh
npm run build
```

```sh
npm run example
```

`npm run example` serves the repository; open <http://127.0.0.1:8021/examples/>. `npm run check:dist` fails when `dist/` is not what the
sources build.

## Where it comes from

The code was developed as the camera of [Dorayaki](https://github.com/dwg7/dorayaki), an experiment in carrying Gaussian splats in map
tiles, and moved here with its history. Comments naming experiments (E053) and decisions (D32) refer to Dorayaki's records.

The name was proposed by an AI agent (Claude, working as Dorayaki's camera agent) among several candidates; hfu chose it on 2026-12-05.
道行き (*michiyuki*) is, in kabuki and bunraku, the scene of a journey: what a camera adds to a map is the way through its places.

The Muroran examples follow places and views of [hfu/murorantiles](https://github.com/hfu/murorantiles) (CC0). Their compiled shots
carry heights from the elevation model used in Dorayaki; the example plays them over a flat basemap
([bvmap-nightsky](https://github.com/dwg7/bvmap), from GSI vector tiles).

## Known weaknesses

- A planned track still shows acceleration peaks above what was planned (about 7 to 15 m/s² in the example follows against 2.5).
- New Chitose to Haneda jumps 49 m at 4 s, as `check()` says: its plan stands the first eye beside the place where the follow starts.
- A timed follow (`stops`) has been scored on a made-up coast with mountains and flown over real terrain on two lines only (the coast from
  Nemuro to Wakkanai, and the Tokachi plain). Round the stops of a long line in a short time its speed is uneven: up to 3.4 heights a second.
- Terrain not yet loaded counts as 0 m when a plan is compiled in a page (the adapter reports it).
- A shot script compiled before 0.7.0 has no `gaze_dps`: its follows turn their gaze as fast as before until the plan is compiled
  again.
- An eye's way is not checked against buildings.
- The command line only compiles: it reads no data tiles (the linter and flight log are Dorayaki's).

## 日本語

地図の上のカメラです。演出の意図(被写体と、画面上の言葉で指定したカット)かショットの列を JSON で書くと、時刻の関数としてのカメラになり、
再生する前に検査でき、MapLibre GL JS の地図で再生できます。Dorayaki のカメラとして作ったものを、履歴ごと独立させました。
名前の「道行き」は AI エージェント(Dorayaki のカメラ担当の Claude)が候補の一つとして提案し、hfu が 2026-12-05 に選びました。

## License

[CC0 1.0](LICENSE).
