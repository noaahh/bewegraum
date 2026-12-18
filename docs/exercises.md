# Exercises, routines and movements

Everything in `content/` is data. `bun run check` validates it and `bun run build` bundles it into `index.html`. Write names, steps and cues in German, like the rest of the interface.

## Add an exercise

```sh
bun run exercise morning-stretch
```

This creates `content/exercises/morning-stretch.json` with a free ID. Fill it in, run `bun run build`, open `index.html`, find the exercise under `Übungen` and choose `Ausprobieren`.

```json
{
  "id": 1000,
  "name": "Morgens strecken",
  "group": "Mobilität & Dehnung",
  "seconds": 30,
  "steps": ["Stell dich bequem hin.", "Streck die Arme langsam nach oben und senk sie wieder."],
  "motion": "deep-squat"
}
```

| Field | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Integer, never reused or changed. Saved routines and history refer to it. |
| `name` | yes | Shown in the library and player. |
| `group` | yes | One of `groups` in `catalog.json`. |
| `steps` | yes | Instructions, one string per step. |
| `seconds` | one of | Duration, 5 to 300. |
| `reps` + `secondsPerRep` | one of | Repetitions (1 to 50) and pace (1 to 300 s). |
| `perSide` | | `true` runs everything on the left, then the right. |
| `sets` | | Repeats, 1 to 20. |
| `motion` | | Key from `motions.json`. Reuses that 3D movement, camera and pictogram. |
| `image` | | A JPEG, PNG or WebP file next to the JSON, used instead of `motion`. |
| `equipment` | | List of items, for example `["Matte"]`. |
| `targets` | | Body regions from `regions` in `catalog.json`. |
| `cue` | | Spoken prompt: a string, or `[{"at": 0, "text": "…"}]` with `at` rising from 0 to below 1 within each repetition, or each 5 seconds for timed exercises. |
| `phases` | | Ordered `[{"name": "…", "steps": […], "cue": …}]`, each running the full amount. |
| `breathing` | | `steady` or `synced` breathing prompts. |
| `caution` | | Spoken warning before the exercise, with a skip button. |
| `alternativeTo` | | ID of the exercise this one can replace. Sides, sets and phase count must match. |
| `libraryOnly` | | `true` keeps it out of the full program. New exercises start with it set. |

Without `motion` or `image`, the player shows the steps. Exercises with `motion` are the richest: see [deep-squat.json](../content/exercises/deep-squat.json) and [ankle-circles.json](../content/exercises/ankle-circles.json).

## Routines, groups and regions

[catalog.json](../content/catalog.json) holds three lists:

- `routines`: prepared sessions, each with a `name`, an optional `description` and `ids`, an ordered list of exercise IDs or `"all"`.
- `groups`: library sections. Only append, since history stores their position.
- `regions`: body regions for `targets`, in the order of the body diagram in `src/ui/muscles.js`.

## Movements

[motions.json](../content/motions.json) maps a movement name to its 3D animation:

| Field | Meaning |
| --- | --- |
| `rig` | Number of the pose in `src/scene/rig.js`. Rigs are numbered 0 to n-1 without gaps. |
| `camera.start` | `[azimuth, elevation]` in degrees for the first view. |
| `camera.detail` | Second angle the camera eases to during training and back, on a 20-second cycle. |
| `pictogram` | 48×48 SVG icon: `head` as `[x, y]`, path strings `body`, `front` (near limbs), `back` (far limbs) and optional `support` (a prop). |

A new 3D movement needs code as well as data:

1. In `src/scene/rig.js`, add a `case` for the next rig number to both switches in `pose(i, time, phase)`. Coordinates are centimetres, +X the athlete's left, +Y up, +Z forward. Place feet and hands; knees and elbows are solved for you.
2. In `src/scene/figure.js`, add the same `case` for the 2D fallback.
3. Add props such as a wall, step or band in `draw` in `src/scene/model.js`.
4. Add the preset to `motions.json` and point an exercise at it.
5. Run `uv run tests/check.py` and `bun run test`, and review any new screenshots before accepting them.

`tests/check.py` samples every movement for segment lengths, joint clearance, knee angles and, for standing movements, balance over the feet.
