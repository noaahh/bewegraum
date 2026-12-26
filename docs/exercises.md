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
| `motion` | | Name of a movement in `motions.json` to reuse, or your own, see [movements](#movements). |
| `image` | | A JPEG, PNG or WebP file next to the JSON, used instead of `motion`. |
| `equipment` | | List of items, for example `["Matte"]`. |
| `targets` | | Body regions from `regions` in `catalog.json`. |
| `cue` | | Spoken prompt: a string, or `[{"at": 0, "text": "…"}]` with `at` rising from 0 to below 1 within each repetition, or each 5 seconds for timed exercises. |
| `voice` | | What the trainer says, see [voice](#voice). Without it, the steps are read out during the pause. |
| `phases` | | Ordered `[{"name": "…", "steps": […], "cue": …}]`, each running the full amount. |
| `breathing` | | `steady` or `synced` breathing prompts. |
| `caution` | | Spoken warning before the exercise, with a skip button. |
| `alternativeTo` | | ID of the exercise this one can replace. Sides, sets and phase count must match. |
| `libraryOnly` | | `true` keeps it out of the full program. New exercises start with it set. |

Without `motion` or `image`, the player shows the steps. Exercises with `motion` are the richest: see [deep-squat.json](../content/exercises/deep-squat.json) and [ankle-circles.json](../content/exercises/ankle-circles.json).

## Voice

Everything you need to know comes before the clock starts, so nobody finds out at the end that they did it wrong.

```json
"voice": {
  "setup": ["Leg den linken Knöchel knapp über das rechte Knie.", "Rücken lang, und nach vorn lehnen."],
  "again": "Linker Knöchel aufs Knie, Brust nach vorn.",
  "hold": ["Zehen anziehen, der Rücken bleibt lang.", "Es zieht links im Po."],
  "push": ["Einatmen, lang werden. Ausatmen, weiter nach vorn.", "Noch tiefer. Und noch ein bisschen."]
}
```

| Field | When it is spoken |
| --- | --- |
| `setup` | In the pause before the first set. The pause grows until the explanation fits. |
| `again` | In the pause before the other side, the next set or the next round. Keep it under four seconds. |
| `hold` | Right after the start: form first, then where the stretch is felt and how to ease it. Later rounds repeat only the first line. |
| `push` | Encouragement for the rest. The last line follows "Noch zehn Sekunden". |

Write the lines for the left side. The app swaps `links` and `rechts` for the right side. `bun run test` checks that the lines fit.

## Routines, groups and regions

[catalog.json](../content/catalog.json) holds three lists:

- `routines`: prepared sessions, each with a `name`, an optional `description` and `ids`, an ordered list of exercise IDs or `"all"`. Repeat an ID to alternate exercises in rounds.
- `groups`: library sections. Only append, since history stores their position.
- `regions`: body regions for `targets`, in the order of the body diagram in `src/ui/muscles.js`.

## Movements

An exercise can bring its own animated movement. You describe a few poses, the app fills in everything between them, solves knees and elbows, and draws the library icon. No code needed.

```sh
bun run exercise arm-raise --movement
```

This adds a sample `motion` to the new exercise file:

```json
"motion": {
  "start": "standing",
  "works": ["arms"],
  "camera": {"start": [40, 10]},
  "poses": [
    {"at": 0},
    {"at": 0.5, "arms": [170, 10, 0]}
  ]
}
```

Both arms hang at the start, are overhead halfway through and come back down. Change the numbers, run `bun run build`, reload `index.html` and look. `bun run check` names any hand or foot that is placed out of reach.

| Field | Required | Meaning |
| --- | --- | --- |
| `start` | | Starting position: `standing` (default), `chair`, `floor` (long sit), `kneeling`, `all-fours`, `back` (knees bent) or `side` (left side up). |
| `poses` | yes | Poses in order. `at` is the moment within a repetition, or within 5 seconds for timed exercises: from 0 to below 1. A pose only lists what changes from the one before. |
| `hold` | | `true` for held stretches: move in once and stay in the last pose. `at` may then be 1. |
| `works` | | What to show in orange: `arms`, `legs`, `leftArm`, `rightArm`, `leftLeg`, `rightLeg`. |
| `props` | | For example `[{"type": "chair", "at": [0, 0, -2]}]`. Types with a place: `chair`, `table`, `wall`, `step`, `cushion`, `towel`. `stick` and `band` go between the hands. |
| `camera` | | `start` and optionally `detail`: `[around, above]` in degrees. `[0, 0]` is the front, `[90, 0]` the athlete's left side. `"focus": "legs"` zooms in on them. |
| `pictogram` | | Only if you want to replace the automatic icon, see below. |

### What a pose can set

Places are `[x, y, z]` in centimetres: x to the athlete's left, y up, z forward. The figure is about 1.8 m tall.

Place what touches something, and use angles for what moves freely:

| Field | Meaning |
| --- | --- |
| `feet`, `hands` | Where ankles or wrists are. A foot flat on the floor has y = 7, a hand y = 6. |
| `legs`, `arms` | `[forward, out, bend]` in degrees from hanging straight down along the trunk. Arms `[90, 0, 0]` point forward, `[0, 90, 0]` to the sides, `[180, 0, 0]` overhead. |
| `hips` | Where the middle of the pelvis is. Standing is `[0, 94, 0]`. |
| `lean`, `sideways` | Trunk tilt in degrees. `lean` 90 is face down, -90 on the back. |
| `roll`, `twist` | Turn the whole body, or only the shoulders, around the trunk. |
| `nod` | Head forward (positive) or back. |
| `knees`, `elbows`, `toes` | Optional directions, for example `"knees": [0, 1, 0]` to point the knees up. |

`feet`, `hands`, `legs`, `arms`, `knees`, `elbows` and `toes` describe the left side, and the right side mirrors them. For one side only, write `leftFoot`, `rightHand`, `leftArm`, `rightLeg`, `leftKnee`, `rightElbow` or `leftToes`. For exercises with `perSide`, describe the left side.

A held stretch and a one-sided movement:

```json
"motion": {
  "start": "standing", "hold": true, "works": ["legs"], "camera": {"start": [80, 8]},
  "poses": [{"at": 0}, {"at": 0.8, "lean": 115, "hips": [0, 93, -12], "arms": [95, 0, 5]}]
}
```

```json
"motion": {
  "start": "all-fours", "works": ["rightArm", "leftLeg"], "camera": {"start": [70, 14]},
  "poses": [{"at": 0}, {"at": 0.5, "rightArm": [165, 0, 0], "leftLeg": [-8, 0, 0]}]
}
```

### Built-in movements

[motions.json](../content/motions.json) lists the movements written in code. Any exercise can reuse one by name.

| Field | Meaning |
| --- | --- |
| `rig` | Number of the pose in `src/scene/rig.js`. Rigs are numbered 0 to n-1 without gaps. |
| `camera` | As above. During training the camera eases to `detail` and back, on a 20-second cycle. |
| `pictogram` | 48×48 SVG icon: `head` as `[x, y]`, path strings `body`, `front` (near limbs), `back` (far limbs) and optional `support` (a prop). Without it, the icon is drawn from the pose. |

Code is only worth it for paths that poses cannot describe, such as knees circling a fixed ankle. Add a `case` for the next rig number in `pose(i, time, phase)` in `src/scene/rig.js`, its props in `src/scene/props.js` and the preset in `motions.json`.

`uv run tests/check.py` samples every movement, built-in or described, for segment lengths, joint clearance and knee angles, and some standing ones for balance over the feet. Run it and `bun run test` after any movement change, and review new screenshots before accepting them.
