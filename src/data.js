import {state} from './state.js'
import {described} from './scene/rig.js'
import {describe} from './scene/poses.js'

// The build replaces CATALOG with the validated content/ catalog.
const catalog = CATALOG

// A movement written in the exercise file gets a rig number above the built-in ones.
function inline({id,motion}){
 const rig=1000+id,start=motion.camera?.start ?? [50,14]
 described[rig]=describe(motion)
 return {...motion,rig,camera:{...motion.camera,start,detail:motion.camera?.detail ?? start}}
}
// Exercise IDs are persisted in profiles, routines, history and checkpoints.
// Keep lookup by ID separate from display order so IDs can have gaps.
export const {groups:blocks, regions, routines:templates, motions} = catalog
export const moveList = catalog.exercises.map(def => ({
 i:def.id, name:def.name, tips:def.steps, b:blocks.indexOf(def.group),
 n:def.seconds ?? def.reps, p:def.secondsPerRep, sec:def.seconds ?? def.reps*def.secondsPerRep,
 side:def.perSide ?? false, sets:def.sets ?? 1, equipment:def.equipment ?? [],
 targets:(def.targets ?? []).map(region=>regions.indexOf(region)),
 phases:def.phases ?? [], cue:def.cue, voice:def.voice, breathing:def.breathing, caution:def.caution,
 motion:typeof def.motion==='object' ? inline(def) : motions[def.motion] ?? null, image:def.image,
 alternativeTo:def.alternativeTo, libraryOnly:def.libraryOnly
}))
export const moves = Object.fromEntries(moveList.map(move=>[move.i,move]))
export const pairs = moveList.filter(m=>m.alternativeTo!=null).map(m=>[m.alternativeTo,m.i])
export const programMoves = moveList.filter(m=>m.alternativeTo==null&&!m.libraryOnly)
export const prepared = [
 ...templates.map(plan=>({...plan,ids:plan.ids==='all'?programMoves.map(m=>m.i):plan.ids})),
 ...blocks.map((name,b)=>({name,ids:programMoves.filter(m=>m.b===b).map(m=>m.i)}))
]
export function activeMove(id){
 const alternative=state.prefs[id]
 return moves[alternative]?.alternativeTo===id ? alternative : id
}
export function exerciseTips(q){
 return q.phases[q.phase]?.steps ?? q.tips
}
export function equipmentLabel(id){
 return moves[id].equipment.join(' · ')
}
