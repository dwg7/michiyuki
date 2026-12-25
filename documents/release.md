# Releasing michiyuki

Status: prepared, **not yet used**. Nothing here has published anything.

## What a release is

A tag `v<version>` on the merge commit of a pull request, with `dist/` built from the tagged sources (`npm run build`, `npm run check:dist`).
Users can always install the tag from GitHub (`npm install github:dwg7/michiyuki#v<version>`). From the first npm release, the same
tag also publishes `@dwg7/michiyuki` to npm.

## Before the first npm release (outside this repository)

1. The npm organization `dwg7` exists (on 2026-12-06 `npm org ls dwg7` said the scope was not found). Creating it is an act of the
   dwg7 group; it is proposed in UNopenGIS issues first. Public scoped packages are free.
2. The first publish is manual, by an owner of the organization, from a clean checkout of the tag: remove `"private": true` from
   `package.json`, `npm ci`, `npm test`, `npm publish --access public`. That creates the package.
3. On npmjs.com, the package's settings: add a trusted publisher (GitHub Actions, repository `dwg7/michiyuki`, workflow
   `publish.yml`). From then on no token is needed.
4. Commit the `package.json` without `"private": true` (the next release carries it).

## Each release

1. A pull request changes the version in `package.json` (and the lock file), `CHANGELOG.md`, and `dist/` (`npm run build`). It passes
   `documents/acceptance.md`, and says how Dorayaki's tours compared.
2. After the merge, the tag is pushed (the owner's decision). `publish.yml` checks that the tag is the version, runs the same checks as
   `ci.yml`, and publishes with provenance. While `package.json` says `"private": true` (before the first npm release) it runs
   the checks and publishes nothing.
3. Dorayaki and other users move to the tag: `npm install --save-exact "michiyuki@github:dwg7/michiyuki#v<version>"` (the name
   `michiyuki` stays the key in their `package.json`; the package's own name being scoped does not change that: checked with a local
   Git dependency on 2026-12-06), or from npm `npm install @dwg7/michiyuki`.

## Names

The package is `@dwg7/michiyuki`; the unscoped `michiyuki` is unregistered on npm (2026-12-06) and is not used. The command is
`michiyuki` (`npx @dwg7/michiyuki compile ...`).
