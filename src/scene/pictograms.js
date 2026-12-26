import {moves} from '../data.js'
import {pictogram} from './figure.js'

// Each movement has a 48-unit pictogram, drawn from its pose if the preset brings none. Text-only exercises use a note.
export function poseSymbol(id) {
  const move=moves[id]
  if (move?.image) return `<img class="pose exercisePhoto" alt="" src="${move.image}">`
  if (!move?.motion) return `<svg class="pose" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
    <rect x="12" y="8" width="24" height="32" rx="4"/><path d="M18 17H30M18 24H30M18 31H25"/>
  </svg>`
  const {head:[x,y],body,front,back,support} = move.motion.pictogram ??= pictogram(move.motion)
  return `<svg class="pose" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    ${support?`<path d="${support}" stroke-width="2" stroke="#bcbcbc"/>`:''}
    <path d="${back}" stroke="#a6a6a6"/>
    <path d="${body}" stroke-width="5.7"/>
    <path d="${front}"/>
    <circle cx="${x}" cy="${y}" r="3.85" fill="currentColor" stroke="none"/>
  </svg>`
}
