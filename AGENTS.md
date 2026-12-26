# Bewegraum

Mobility and stretching app that ships as one offline `index.html`. Use bun.

## Adding content

- Exercise: `bun run exercise <slug>`, then fill in `content/exercises/<slug>.json` following `docs/exercises.md`. Reuse a 3D movement from `content/motions.json` when one fits; otherwise describe a new one. Remove `libraryOnly` only if asked to put it into the full program.
- Routine: add to `routines` in `content/catalog.json`, referencing exercise IDs.
- New 3D movement: `bun run exercise <slug> --movement`, then describe the poses in that file following "Movements" in `docs/exercises.md`. Look at it in the built app before you finish. Add a rig in code only if poses cannot describe the movement.
- Write names, steps and cues in German, short and in the second person, like the existing exercises.
- Never change or reuse an existing exercise ID, and only append to `groups` and `regions`.

## Code

- App code is ES modules in `src/`, entry `src/main.js`. Shared mutable state lives in `src/state.js`. Functions called from inline `onclick` markup must be listed in the `window` bindings in `src/main.js`.
- Keep the interface German, monochrome and usable with a keyboard. Keep it offline and self-contained; store profiles and history in the browser.

## Before committing

Run `bun run check` and `bun run test`. For movement changes also run `uv run tests/check.py`. Update screenshot baselines only for intended visual changes.
