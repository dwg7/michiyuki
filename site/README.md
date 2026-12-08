# site/

The michiyuki demo site, published at <https://dwg7.github.io/michiyuki/>.

One page that loads every tour: radio department, the shot recipes, and the
Muroran tours. It imports michiyuki from `../src/`, so the site always runs
the latest development version on `main`; the tour data comes from
`../examples/`, which stays the single source of truth.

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
