# Data in the examples

The rest of this repository is CC0. The data here is not: each file keeps the license it came from, and says so inside the file.

| File | From | License |
| --- | --- | --- |
| `chuo-line-kanda-tokyo.geojson` | OpenStreetMap (ways listed in the file, data of 2025-09-14), simplified to six points | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/); credit: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) |
| the line in `../plans/nemuro-wakkanai.json` | [Global Map Japan](https://www.gsi.go.jp/kankyochiri/gm_jpn.html), by way of `src/coast.json` in [dwg7/tobe](https://github.com/dwg7/tobe): moved a little off the coast and simplified | [GSI's terms for its content](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html); credit: Global Map Japan © Geospatial Information Authority of Japan |

The tracking plan (`examples/plans/recipes/tracking.json`) holds a copy of the line; `test/recipes/tracking-data.test.ts` keeps the two
equal. `examples/recipes.html` shows the credit while the tracking recipe is the one chosen.
