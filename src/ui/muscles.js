import {state} from '../state.js'
import {blocks, moves, regions} from '../data.js'
import {htmlText} from './routines.js'
import {browse, dlg, icon} from './app.js'

// Broad regions used for navigation, not a measurement of muscle activation.
function bodyDiagram(selected){
 const shape=(group,d)=>`<path fill="${selected.includes(group)?'#383838':'#e8e8e8'}" d="${d}"/>`
 function half(back){
  return shape(-1,'M0 10 Q14 9 12 25 Q10 35 6 37 L7 43 L18 47 L0 56 Z')+
   shape(0,'M18 46 Q36 45 36 68 L26 72 L21 57 Z')+
   shape(-1,'M26 72 L36 68 Q42 83 40 94 Q46 102 46 123 L50 134 Q50 146 43 140 L39 126 L29 95 Z')+
   (back?
   shape(1,'M0 41 L18 46 L25 66 L19 88 L9 95 L0 79 Z')+
   shape(4,'M0 79 L9 95 L19 88 L18 105 L23 114 L0 118 Z')+
   shape(6,'M0 118 Q16 106 23 114 Q30 122 27 141 Q12 149 0 137 Z')+
   shape(8,'M2 140 Q17 149 27 141 L22 186 L10 186 Q3 166 2 140 Z')+
   shape(10,'M10 186 L22 186 Q30 204 22 219 L18 244 L10 244 Q10 224 6 214 Q3 202 10 186 Z'):
   shape(2,'M0 45 L18 46 L25 66 Q15 77 0 71 Z')+
   shape(3,'M0 71 Q15 77 25 66 L18 97 L20 107 L0 124 Z')+
   shape(5,'M0 124 L20 107 L25 118 L11 139 Z')+
   shape(9,'M0 124 L11 139 L10 176 Q5 171 2 149 Z')+
   shape(7,'M11 139 L25 118 Q32 135 22 184 L10 184 Z')+
   shape(11,'M10 184 L22 184 Q27 206 20 222 L18 244 L10 244 L6 210 Z'))+
   shape(12,'M10 244 L18 244 L26 258 Q28 263 9 261 Z')
 }
 return `<svg viewBox="0 0 270 288" role="img" aria-label="Vorder- und Rückseite des Körpers">${[false,true].map((back,j)=>{
  const paths=half(back)
  return `<g transform="translate(${70+130*j} 0)" stroke="#fff" stroke-width="1.4" stroke-linejoin="round">${paths}<g transform="scale(-1 1)">${paths}</g><text text-anchor="middle" y="282" fill="#686868" stroke="none" font-size="12">${back?'Hinten':'Vorne'}</text></g>`
 }).join('')}</svg>`
}
export function muscleMap(i){
 if(!moves[i].targets.length)return ''
 return `<section class="muscles"><div>${bodyDiagram(moves[i].targets)}</div><div><h4>Muskelgruppen</h4>${moves[i].targets.map(n=>`<button onclick="filterMuscle(${n})">${htmlText(regions[n])} ${icon('right')}</button>`).join('')}</div></section>`
}
export function filterMuscle(n){dlg.close();state.moveQuery='';state.filter=n+blocks.length;browse();window.scrollTo(0,0)}
export function libraryFilters(){
 const options=(entries,start)=>entries.map((name,n)=>`<option value="${start+n}" ${state.filter===start+n?'selected':''}>${htmlText(name)}</option>`).join('')
 return `<option value="-1">Alle Übungen</option><optgroup label="Bereiche">${options(blocks,0)}</optgroup><optgroup label="Muskelgruppen">${options(regions,blocks.length)}</optgroup>`
}
