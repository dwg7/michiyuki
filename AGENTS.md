# AGENTS.md

michiyuki is a camera over a map (README.md). An experiment at 0.x, not a standard.

```sh
npm install
npm run typecheck
npm test
npm run build        # dist/ (commit it)
npm run check:dist
npm run check:motion # moves as the release before it did (documents/acceptance.md)
npm run example      # http://127.0.0.1:8021/examples/
```

- `src/` imports nothing outside itself; MapLibre only by type. Tests import the two entries, `src/index.js` and `src/maplibre.js`
  (test/boundary.test.ts). `cli/` is plain Node over `dist/`.
- A camera is a function of time. Safety is checked before playing, not repaired during it.
- A change of a plan or shot field changes the type, the schema and CHANGELOG.md together (test/schema.test.ts).
- What a release must pass, and how an improvement is judged: documents/acceptance.md. A new kind of movement brings a case in
  `test/motion/`.
- A release is a tag with `dist/` built from the tagged sources.
- American English (`color`). CC0. No credentials or personal data.
