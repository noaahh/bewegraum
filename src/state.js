// Mutable state that several modules read and write.
// The owning module named below sets the initial value in its init().
export const state = {
  // ui/app.js: preferences, the workout queue and playback
  prefs: undefined, block: -1, single: null, queue: [], ids: [], pos: 0, run: false, started: false,
  lib: false, elapsed: 0, demo: true, preview: 0, filter: -1, moveQuery: '',
  // ui/experience.js: current screen and plan selection
  screen: 'today', draft: null, learning: null, sessions: [], selected: 0,
  // ui/routines.js
  routine: null,
  // ui/extras.js: training history
  journal: [], session: null, stored: true,
  // scene/viewer.js: renderer and camera
  engine: undefined, angle: null, slow: false,
  // ui/session.js: audio for the countdown tones
  toneContext: undefined,
  // ui/keys.js
  usingKeys: false
}
