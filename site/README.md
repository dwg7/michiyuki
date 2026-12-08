# site/

The michiyuki demo site, published at <https://dwg7.github.io/michiyuki/>.

One page that loads every tour: radio department, the shot recipes, the
Muroran tours, and the flights. It imports michiyuki from `../src/`, so the
site always runs the latest development version on `main`; the tour data
comes from `../examples/`, which stays the single source of truth.

A tour too heavy to embed in the page is not embedded: its catalog entry in
`src/main.js` gives a `url` instead of tour data, and the page fetches the
shot script when the tour is chosen. The file lives in `public/tours/` (a
copy of the example's `shots.json`; refresh it when the tour is recompiled)
and the build copies it to `../docs/tours/`, next to the page.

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
