import {state} from '../state.js'
import {moveList, moves, prepared, templates} from '../data.js'
import {thumbnail} from '../scene/viewer.js'
import {customMove} from './extras.js'
import {countLabel, dose, duration, home, leaveScreen, planCard, planLink, preparedPlan, selectSaved} from './experience.js'
import {restoreChoice} from './keys.js'
import {$, btn, dlg, icon, main, matchesMove, panel, save, searchKey} from './app.js'


const htmlEscapes={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}
export function htmlText(s){
 return String(s).replace(/[&<>"']/g,c=>htmlEscapes[c])
}
export function togglePin(j){
 const name=state.prefs.routines[j].name
 state.prefs.pinned=state.prefs.pinned===name?null:name
 save()
 routines()
}
export function availablePlan(plan){
 return !!plan?.ids?.length && plan.ids.every(id=>moves[id])
}
export function routines(){
 leaveScreen('routines')
 const saved=state.prefs.routines||[]
 const cards=templates.map((_,i)=>preparedPlan(i)).filter(plan=>plan.ids.length)
 const groups=prepared.slice(templates.length).map((_,i)=>preparedPlan(i+templates.length)).filter(plan=>plan.ids.length)
 main.innerHTML=`<section class="dashboard">
  <div class="pageHeading row">
   <h1>Routinen</h1>
   <button class="primary" onclick="editor()">${icon('plus')} Neue Routine</button>
  </div>
  ${saved.length?`<div class="sectionHeading"><h2>Meine Routinen</h2></div>
   <div class="savedRoutines">${saved.map((r,j)=>`<article class="savedRoutine">
    <button class="loadRoutine" ${availablePlan(r)?'':'disabled'} ${planLink(j,true)}>
     <span class="miniArt">${thumbnail(r.ids[0])}</span>
     <span>${htmlText(r.name)}<small>${availablePlan(r)?duration(r)+' · '+countLabel(r.ids.length):'Übung fehlt · Routine bearbeiten'}${state.prefs.pinned===r.name?' · Auf Heute':''}</small></span>
     ${icon('right')}
    </button>
    <button class="textAction" aria-pressed="${state.prefs.pinned===r.name}" onclick="togglePin(${j})">${state.prefs.pinned===r.name?'Lösen':'Merken'}</button>
    ${btn('config',htmlText(r.name)+' bearbeiten','editor('+j+')')}
   </article>`).join('')}</div>`:''}
  <div class="sectionHeading"><h2>Vorbereitete Sessions</h2></div>
  <div class="sessionGrid">${cards.map(plan=>planCard(plan)).join('')}</div>
  ${groups.length?`<div class="sectionHeading"><h2>Einzelne Bereiche</h2></div>
  <div class="areas">${groups.map(plan=>`<button class="area" ${planLink(plan.tint)}>
   <span class="miniArt">${thumbnail(plan.ids[0])}</span>
   <span>${htmlText(plan.name)}<small>${duration(plan)} · ${countLabel(plan.ids.length)}</small></span>${icon('right')}
  </button>`).join('')}</div>`:''}
  ${!cards.length&&!groups.length?'<button class="secondary" onclick="adjustments()">Ausgelassene Übungen prüfen</button>':''}
 </section>`
}
export function editor(j=-1,source=null,append=null,pin=false){
 const base=source||state.prefs.routines?.[j]||{name:'',ids:[]}
 const list=base.ids.map((id,n)=>({id,n:base.amounts?.[n]??(moves[id]?customMove(id).n:null)})).filter(item=>moves[item.id])
 if(append!=null)list.push({id:append,n:customMove(append).n})
 leaveScreen('editor')
 main.innerHTML=`<section class="routineEditor"><button class="textAction" onclick="routines()">${icon('left')} Routinen</button><div class="pageHeading"><h1>${j<0?'Routine erstellen':'Routine bearbeiten'}</h1></div><form id="routineForm"><div class="editorTop"><label>Name der Routine<input id="routineName" type="text" maxlength="48" required placeholder="z. B. Mein Abendprogramm"></label><div><p class="small" id="estimate" aria-live="polite"></p><button class="primary">${pin?'Speichern und merken':'Routine speichern'}</button></div></div><p id="issue" role="alert">${base.ids.some(id=>!moves[id])?'Nicht mehr verfügbare Übungen werden beim Speichern entfernt.':''}</p><div class="editorLayout"><section><h2>Dein Ablauf</h2><p class="small">Ziehe die Übungen in die gewünschte Reihenfolge oder nutze die Pfeile.<span class="keyNote"> Alt + ↑ ↓</span></p><div id="order"></div>${j>=0?'<button type="button" id="deleteRoutine">Routine löschen</button>':''}</section><section><h2>Übungen hinzufügen</h2><label class="searchLabel">Übung suchen <kbd class="keyNote">/</kbd><input type="search" id="exerciseSearch" placeholder="Name oder Körperbereich"></label><div id="exercisePicker"></div></section></div></form></section>`
 let name=base.name
 if(j<0&&source){let suffix=1;while(state.prefs.routines?.some(r=>r.name.toLocaleLowerCase()===name.toLocaleLowerCase()))name=base.name.slice(0,41)+' ('+(++suffix)+')'}
 $('#routineName').value=name
 let from
 function reorder(a,b){
  if(a===b||b<0||b>=list.length)return
  list.splice(b,0,list.splice(a,1)[0])
  draw()
  restoreChoice($('#order').children[b].querySelector('input'))
 }
 function estimate(){
  $('#estimate').textContent=duration({ids:list.map(x=>x.id),amounts:list.map(x=>x.n)})+' · '+countLabel(list.length)
 }
 function draw(){
  estimate()
  $('#order').innerHTML=list.length?list.map(({id,n},index)=>`<article class="step" draggable="true"><span><span class="small">${index+1}</span> ${htmlText(moves[id].name)}<label>${moves[id].p?'Wdh.':'Sek.'}${moves[id].side?' je Seite':''}<input aria-label="${htmlText(moves[id].name)} Menge ${index+1}" type="number" required min="${moves[id].p?1:5}" max="${moves[id].p?50:300}" value="${n}"></label></span><button type="button" aria-label="Nach oben" ${!index?'disabled':''}>↑</button><button type="button" aria-label="Nach unten" ${index===list.length-1?'disabled':''}>↓</button><button type="button" aria-label="Entfernen">${icon('close')}</button></article>`).join(''):'<p class="empty">Wähle deine erste Übung aus.</p>'
  main.querySelectorAll('.step').forEach((row,n)=>{
   const [up,down,remove]=row.querySelectorAll('button')
   up.onclick=()=>reorder(n,n-1);down.onclick=()=>reorder(n,n+1);remove.onclick=()=>{
    list.splice(n,1);draw()
    restoreChoice($('#order').children[Math.min(n,list.length-1)]?.querySelector('input')||$('#exerciseSearch'))
   }
   row.onkeydown=e=>{
    if(state.prefs.shortcuts!==false&&e.altKey&&!e.ctrlKey&&!e.metaKey&&['ArrowUp','ArrowDown'].includes(e.key)){
     e.preventDefault()
     reorder(n,n+(e.key==='ArrowUp'?-1:1))
    }
   }
   row.querySelector('input').oninput=e=>{list[n].n=+e.target.value;estimate()}
   row.ondragstart=e=>{from=n;e.dataTransfer.setData('text/plain',String(n))};row.ondragover=e=>{if(from!=null){e.preventDefault();row.classList.add('over')}};row.ondragleave=()=>row.classList.remove('over');row.ondragend=()=>{from=null;row.classList.remove('over')};row.ondrop=e=>{e.preventDefault();if(from!=null)reorder(from,n);from=null}
  })
  $('#routineForm .primary').disabled=!list.length
 }
 function picker(){const term=$('#exerciseSearch').value.toLocaleLowerCase();$('#exercisePicker').innerHTML=moveList.filter(m=>matchesMove(m,term)).map(m=>`<button type="button" class="pickerMove" aria-label="${htmlText(m.name)} hinzufügen" data-id="${m.i}"><span class="miniArt">${thumbnail(m.i)}</span><span>${htmlText(m.name)}<small>${dose(customMove(m.i))}</small></span><span>${icon("plus")}</span></button>`).join('')||'<p class="empty">Keine passende Übung gefunden.</p>';main.querySelectorAll('.pickerMove').forEach(b=>b.onclick=()=>{const id=+b.dataset.id;list.push({id,n:customMove(id).n});draw();if(state.usingKeys){$('#exerciseSearch').focus();$('#exerciseSearch').select()}})}
 $('#routineForm').addEventListener('refresh',()=>{estimate();picker()})
 $('#exerciseSearch').oninput=picker
 $('#exerciseSearch').onkeydown=e=>searchKey(e,'.pickerMove')
 $('#routineForm').onkeydown=e=>{
  if(e.key!=='Enter'||e.isComposing)return
  if((e.ctrlKey||e.metaKey)&&state.prefs.shortcuts!==false){
   e.preventDefault()
   $('#routineForm .primary').click()
  }else if(e.target.id==='routineName'){
   e.preventDefault()
   $('#exerciseSearch').focus()
  }
 }
 $('#routineForm').onsubmit=e=>{
  e.preventDefault();const name=$('#routineName').value.trim();state.prefs.routines??=[]
  if(!name||state.prefs.routines.some((r,k)=>k!==j&&r.name.toLocaleLowerCase()===name.toLocaleLowerCase())){$('#issue').textContent='Bitte einen eindeutigen Namen eingeben.';$('#routineName').focus();return}
  if(pin||(j>=0&&state.prefs.pinned===state.prefs.routines[j]?.name))state.prefs.pinned=name
  const result={name,ids:list.map(x=>x.id),amounts:list.map(x=>x.n)}
  state.prefs.routines[j<0?state.prefs.routines.length:j]=result;save();if(pin)home();else selectSaved(state.prefs.routines.indexOf(result))
 }
 if(j>=0)$('#deleteRoutine').onclick=()=>{panel('Routine löschen?',`<p>Der Trainingsverlauf bleibt erhalten.</p><button class="primary" id="confirmDelete">Löschen</button>`);$('#confirmDelete').onclick=()=>{if(state.prefs.pinned===state.prefs.routines[j].name)state.prefs.pinned=null;state.prefs.routines.splice(j,1);save();dlg.close();routines()}}
 draw();picker()
 restoreChoice($('#routineName'))
}

export function init(){
 state.routine=null
}
