# site/

The michiyuki demo site, published at <https://dwg7.github.io/michiyuki/>.

One page that loads every tour: radio department, the shot recipes, the
Muroran tours, the Nagasaki tours (the shipyards, Unzen, the whole prefecture) and the flights. It imports michiyuki from `../src/`, so the
site always runs the latest development version on `main`; the tour data
comes from `../examples/`, which stays the single source of truth.

One tour, Nemuro to Wakkanai, is a plan (`../examples/plans/nemuro-wakkanai.json`)
and is compiled in the page when it is chosen, over a few coarse elevation
tiles fetched first; the others are shot scripts, compiled ahead of time, and
play as they were compiled. So it is the one that shows what the latest
compiler does. Its line is processed from Global Map Japan © Geospatial
Information Authority of Japan, and the page credits it.

A tour too heavy to embed in the page is not embedded: its catalog entry in
`src/main.js` gives a `url` instead of tour data, and the page fetches the
shot script when the tour is chosen. The New Chitose to Haneda flight's shot
script is content, not part of this repository: it is published in the
dwg7/michiyuki-tours repository, and the catalog points at the pinned
release `new-chitose-haneda/2026-12-09.1` there. The Kawazu loop bridge tour
is published the same way, at the pinned release `kawazu-loop/2026-12-09.1`;
its plan and source stay in `../examples/kawazu-loop/`. A new release of
either tour is a new pinned URL in the catalog, never a file changed in
place. A shot's `caption` (a plan beat's) is shown as one line over the map; the
player only hands it over, the page shows it. The 1st Avenue, New York tour is
not on the page: its basemap and terrain are Japan's.

## Small screens

On a screen up to 640 px wide or 480 px high the map is the page. The tour
picker stays at the top, MapLibre's buttons beside it, and the tour's control is
one strip along the bottom. The rest of the panel (what to look for, the
figures, the links and the sources) is folded behind the button beside the
picker; an amber dot on it says that a warning is among the text. Why a tour
could not be loaded is never folded. The map's credits are open for six seconds
after a tour is chosen, then fold into MapLibre's own button. The media query
in `index.html` and `PHONE` in `src/main.js` ask the same question.

The dial under MapLibre's buttons is
[maplibre-gl-tile-tachometer-control](https://github.com/hfu/maplibre-gl-tile-tachometer-control),
pinned to a commit; `npm install` builds it. It is the site's dependency, not
the library's: `TileControl` stays in michiyuki as it is.

## Build

```sh
npm install
npm run build
```

The build (Vite, single-file) writes one self-contained file, `../docs/index.html`,
with all JavaScript and CSS embedded. GitHub Pages serves `docs/` on `main`.
Rebuild and commit `docs/` after a change to the library or the tours.

The map's basemap is bvmap-koicha-nightsky and its terrain is Mapterhorn
Japan Bridge, both on stars.optgeo.org; `?basemap=` and `?tour=` override the
defaults.
