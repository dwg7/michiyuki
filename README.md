# michiyuki

A camera over a map. A tour is written either as a **director plan** (subjects, and beats framed in screen terms: "fill 0.8 of the
screen from the north") or as a **shot script** (look-at points and cameras in meters and degrees). Both are JSON, with schemas. A plan
compiles into a shot script; a shot script is a camera as a function of time, which can be checked before it plays and played on a
[MapLibre GL JS](https://maplibre.org/) map.

Version 0.x: an experiment, not a standard. Names and files may change; changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Use

No npm publication yet. Depend on a tag:

```sh
npm install github:dwg7/michiyuki#v0.1.0
```

```js
import { compileTour, playShots } from "michiyuki";

const tour = compileTour(planOrShotScript, { viewport: { width: 1280, height: 800 }, world: { ground } });
tour.duration;          // seconds
tour.sample(12);        // the camera at second 12
tour.check();           // speed, acceleration, turning; what could not be checked is listed in notChecked
playShots(map, tour.script, { groundAt: ground });
```

Everything about the world (`ground`, `isSea`, `top`, `hasData`) is an optional function. A check that cannot be made is reported as not
made, never as passed. A page can also take the one module, `dist/michiyuki.js`, which imports nothing at run time (MapLibre appears
only in its types).

| Path | What |
| --- | --- |
| `src/` | the camera; `index.ts` is the entry point |
| `schema/` | JSON Schemas (draft 2020-12) of the shot script and the director plan |
| `dist/` | one ES module and its types, committed at each tag |
| `examples/` | a page that plays three tours of Muroran over a public basemap |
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

- A planned track's first and last seconds show acceleration peaks (14 to 21 m/s² against 2.5 planned).
- Terrain not yet loaded counts as 0 m when a plan is compiled in a page.
- An eye's way is not checked against buildings.
- Comfort limits are spread over the code.
- There are no command-line tools here yet: Dorayaki's read its own elevation model and tiles.

## 日本語

地図の上のカメラです。演出の意図(被写体と、画面上の言葉で指定したカット)かショットの列を JSON で書くと、時刻の関数としてのカメラになり、
再生する前に検査でき、MapLibre GL JS の地図で再生できます。Dorayaki のカメラとして作ったものを、履歴ごと独立させました。
名前の「道行き」は AI エージェント(Dorayaki のカメラ担当の Claude)が候補の一つとして提案し、hfu が 2026-12-05 に選びました。

## License

[CC0 1.0](LICENSE).
