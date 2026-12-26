# Bewegraum

Guided mobility and stretching sessions in a single HTML file. Pick a routine, learn each movement from a rotatable 3D demonstration, and follow along with a timer. No gym equipment needed: most exercises use only a mat or a wall. Profiles and history stay in your browser.

[Open Bewegraum](https://noaahh.github.io/bewegraum/)

![Bewegraum: library with 3D previews, a rotatable exercise demo and a guided training timer](docs/demo.gif)

## Features

- 33 stretches and bodyweight exercises for hips, calves, knees, chest and posture, each with a 3D demonstration, written steps and target regions
- Prepared routines, plus your own with custom amounts, order and alternatives
- Timer with sets, sides, rounds and rest, a voice that explains first and encourages last, and resume after a reload
- Local profiles and session history, no account or server
- Full keyboard control and an optional TV mode with a phone remote

## Usage

Open the [hosted version](https://noaahh.github.io/bewegraum/), or save that page: it's a single self-contained file that also works offline. The [user guide](docs/guide.md) covers training, shortcuts, the TV remote and where your data lives.

## Contributing

New exercises and routines are welcome. The easiest way is to ask your coding agent, for example "Add a seated hamstring stretch to Bewegraum". [AGENTS.md](AGENTS.md) gives it the whole workflow.

To do it by hand:

- Exercise: run `bun run exercise my-exercise` and fill in the JSON. It can reuse one of the 33 existing 3D movements, bring its own, show a photo or just list steps.
- Routine: add it to `routines` in `content/catalog.json`.
- New 3D movement: run `bun run exercise my-exercise --movement` and describe a few poses in the same JSON file, no code needed. See [movements](docs/exercises.md#movements).

The [exercise reference](docs/exercises.md) lists every field. Run `bun run test` and open a pull request.

## Development

```sh
bun install
bun run build   # build index.html
bun run test    # build, then run the Playwright tests
bun run demo    # re-record docs/demo.gif (needs ffmpeg)
```

Every push to `main` builds `index.html` and deploys it to GitHub Pages.

## License

[MIT](LICENSE). Bundles [Three.js](https://github.com/mrdoob/three.js/blob/r160/LICENSE) and [DM Sans](src/assets/font/LICENSE) under their own licenses.
