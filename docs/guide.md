# User guide

## Training

- `Heute` shows the current plan: a paused workout first, then a pinned routine, then the first prepared session. `Training starten` begins it. `Anpassen` changes amounts or swaps exercises for this session only.
- `Routinen` holds the prepared sessions and your own. `Übungen` is the library, where each exercise has steps, a rotatable 3D figure, slow motion and an `Ausprobieren` trial.
- The voice explains each exercise before its clock starts, gives the form cues first and encourages you toward the end. A second side or round only gets a short reminder. Turn off `Übungen vor dem Start erklären` once you know the exercises.
- Pausing keeps the figure in view. `Optionen` lets you skip, replace or finish early. Completed intervals always count.
- `Einstellungen` covers camera motion, breathing cues, rest between exercises and written steps instead of the 3D figure.

## Keyboard

Press `?` for the shortcuts of the current screen.

| Key | Action |
| --- | --- |
| `H` `R` `U` `V` | Heute, Routinen, Übungen, Verlauf |
| `Space` | Pause or resume |
| `←` `→` | Previous or next interval |
| `Shift` + arrows | Rotate the figure |
| `/` | Search |
| `,` | Settings |
| `Esc` | Leave focus or open the pause menu |

## TV and phone remote

`Auf TV starten` opens the large view. For a phone remote, run `bun run tv` on a computer in a trusted home network, open the printed link on the TV and scan the QR code with your phone. Anyone with the phone link can control playback, so avoid public Wi-Fi and port forwarding.

## Your data

Profiles, settings and history stay in this browser's local storage. An unfinished workout is saved every second and resumes after a reload. History counts completed intervals. Browsers without WebGL show 2D figures.
