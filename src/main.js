import {state} from './state.js'
import {moves} from './data.js'
import './scene/pictograms.js'
import './scene/figure.js'
import {joint, pose} from './scene/rig.js'
import './scene/model.js'
import {init as initViewer, autoView, camera, openMove, setView, slower} from './scene/viewer.js'
import './ui/cues.js'
import {init as initProfiles, chooseProfile, nameProfile} from './ui/profiles.js'
import {init as initExtras, adjustments, customMove, editMove, pickVariant, recordInterval, showHistory, variants} from './ui/extras.js'
import {init as initRoutines, editor, routines, togglePin} from './ui/routines.js'
import {filterMuscle} from './ui/muscles.js'
import {init as initSession, checkpoint, countdown, rate} from './ui/session.js'
import {init as initTv, enterTV, tvOptions} from './ui/tv.js'
import {init as initExperience, addLearning, adjustDraft, backFromLearning, backFromOverview, changeDraft, chooseSession, currentPlan, dose, editActiveDose, finishEarly, home, learnAlternative, learnPlan, openMenu, overview, paintLearning, pauseOptions, pinCurrent, preparedPlan, previewStep, removeDraft, renderLearning, repeatCue, replaceActive, replaceDraft, resumeWorkout, selectPrepared, selectSaved, selectSession, skipExercise, startDraft, startSelected, tryLearning, viewSession} from './ui/experience.js'
import {init as initKeys, bindKeys, showKeys} from './ui/keys.js'
import {init as initApp, $, browse, dlg, filterMoves, focusMode, go, instructions, jump, paint, pause, refreshPlans, render, reset, save, sequence, setSteps, settings, solo, sound, toggle} from './ui/app.js'

// Inline handlers in the markup and the test suite reach the app through window.
Object.assign(window, {
 $, addLearning, adjustDraft, adjustments, autoView, backFromLearning, backFromOverview, bindKeys, browse, camera, changeDraft, checkpoint, chooseProfile, chooseSession, countdown, currentPlan, customMove, dlg, dose, editActiveDose, editMove, editor, enterTV, filterMoves, filterMuscle, finishEarly, focusMode, go, home, instructions, joint, jump, learnAlternative, learnPlan, moves, nameProfile, openMenu, openMove, overview, paint, paintLearning, pause, pauseOptions, pickVariant, pinCurrent, pose, preparedPlan, previewStep, rate, recordInterval, refreshPlans, removeDraft, render, renderLearning, repeatCue, replaceActive, replaceDraft, reset, resumeWorkout, routines, save, selectPrepared, selectSaved, selectSession, sequence, setSteps, setView, settings, showHistory, showKeys, skipExercise, slower, solo, sound, startDraft, startSelected, toggle, togglePin, tryLearning, tvOptions, variants, viewSession
})
for (const key of Object.keys(state)) {
 Object.defineProperty(window, key, {configurable: true, get: () => state[key], set: value => { state[key] = value }})
}

initViewer()
initProfiles()
initExtras()
initRoutines()
initSession()
initTv()
initExperience()
initKeys()
initApp()
