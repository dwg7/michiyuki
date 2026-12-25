# What a release must pass

You use michiyuki and a new version is out: does your tour still play as it did? A version number below 1.0 does not answer that. This
page does. It says what every release passes, and how a change that is meant to improve something is judged. These are the least a
release must do, not a proof that a camera move is good; that is looked at (below).

## Every release

| | What holds | How it is checked |
|---|---|---|
| 1 | **A compiled shot script plays as before.** The camera is the same at every tenth of a second: 1 mm, 0.001 degrees; the length within 1 ms. | `npm run check:motion`, in CI |
| 2 | **A plan compiled again moves as before, or CHANGELOG.md names it** and says what changes and by how much. | `npm run check:motion`, in CI |
| 3 | **Nothing disappears unannounced.** An export or a field to be removed is named in CHANGELOG.md, with what to use instead, one minor version before it goes, and again when it goes. | that it is named when it goes: `npm run check:motion`, in CI. The notice before it: the pull request |
| 4 | Types, tests, and `dist/` built from the sources. | `npm run typecheck`, `npm test`, `npm run check:dist`, in CI |
| 5 | **A real user's tours are compared before the tag:** Dorayaki's shot scripts and plans, with the command below. | by hand; the result is in the release's pull request |

If a compiled script has to play differently (a fault that cannot be mended otherwise), that is an exception to 1. It needs the owner's
decision, its own heading in CHANGELOG.md, and the case taken out of the check in the same pull request, so that it is seen.

The check covers the examples and `test/motion/`, over flat ground and made-up hills. A new kind of movement brings a case with it. What no
case covers is not promised: how a tour is drawn, when tiles arrive, and tours unlike these.

## Check your own tours

In a clone of this repository, with the version you are on in place of `v0.9.0`:

```sh
git fetch --tags && npm install && npm run build
npm run check:motion -- --against v0.9.0 path/to/shots.json path/to/plan.json
```

It says which files give another camera, by how much and between which seconds. Plans are compiled over made-up ground, so this compares
two versions; it does not show your tour over its own terrain. A plan that cannot be compiled over that ground is listed as skipped.

## A change that is meant to improve something

Written in the issue before the work starts:

1. **What counts as done, in numbers,** with a case that shows the fault now ([#73](https://github.com/dwg7/michiyuki/issues/73) is the model).
2. **What may get worse, and how far.** An improvement usually costs something. #73 allowed the flow between stops a spread of 0.25; the
   change took it from 0.09 to 0.24.

And in the pull request:

3. The numbers of 1 as tests, and the numbers of 2 before and after, also when they are within what was allowed.
4. The movement looked at over real terrain, played, and by whom. If it was not, the pull request says so.

Numbers fixed after seeing the result do not count: whoever makes the change would be marking their own work. If a number turns out to be the
wrong one, it is changed in the issue, with the reason, before the change is merged.
