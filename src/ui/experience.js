import {state} from '../state.js'
import {activeMove, blocks, equipmentLabel, exerciseTips, moves, prepared, templates} from '../data.js'
import {poseSymbol} from '../scene/pictograms.js'
import {bindScene, display, mediaElement, stopPreview, thumbnail, viewMenu} from '../scene/viewer.js'
import {customMove, pairFor, sessionText} from './extras.js'
import {availablePlan, editor, htmlText, routines} from './routines.js'
import {muscleMap} from './muscles.js'
import {restTime} from './voice.js'
import {checkpoint, feedback, forgetSession, restoreSession} from './session.js'
import {enterTV} from './tv.js'
import {bindKeys, restoreChoice} from './keys.js'
import {$, browse, btn, dlg, go, icon, intervalLabel, main, paint, panel, pause, render, reset, save, say, syncPlayback, tabs, toggle} from './app.js'

let learnReturn='library',overviewReturn='routines',overviewOrigin=null
export function planMove(plan,index){
 const m=customMove(plan.ids[index]),n=plan.amounts?.[index]??m.n
 return {...m,n,sec:n*(m.p||1)}
}
function planTime(plan){
 if(!plan.ids.length)return 0
 return plan.ids.reduce((total,id,i)=>{
  const m=planMove(plan,i)
  const start=restTime(m,plan.ids.indexOf(id)<i,!i)
  return total+start-state.prefs.rest+m.sets*(m.side?2:1)*(state.prefs.rest+m.sec*(m.phases.length||1))
 },0)
}
function minutes(seconds){return Math.ceil(seconds/60)+' Min.'}
export function duration(plan){return minutes(planTime(plan))}
export function countLabel(n){return n+(n===1?' Übung':' Übungen')}
export function dose(m){
 const repeat=m.sets*(m.phases.length||1)
 return (repeat>1?repeat+' × ':'')+m.n+(m.p?' Wdh.':' Sek.')+(m.side?' je Seite':'')
}
export function supplies(plan){
 const list=new Set()
 for(const id of plan.ids)for(const item of moves[id].equipment)list.add(item)
 return [...list].join(' · ')||'Keine Hilfsmittel'
}
export function leaveScreen(next){
 stopPreview()
 pause()
 if(dlg.open&&state.screen!==next)dlg.close()
 if(document.fullscreenElement&&document.body.classList.contains('tv'))document.exitFullscreen().catch(()=>{})
 if(state.screen!==next||next==='learn'){
  if(state.usingKeys)main.focus({preventScroll:true})
  window.scrollTo(0,0)
 }
 state.screen=next;state.lib=true;document.body.className=''
 tabs()
}
export function navState(){
 const previous=document.body.dataset.screen
 const section={overview:overviewReturn,editor:'routines',learn:learnReturn==='overview'?overviewReturn:learnReturn}[state.screen]||state.screen
 for(const [id,value] of [['program','today'],['routineNav','routines'],['library','library']]){
  const b=$('#'+id)
  b.classList.toggle('active',section===value)
  b.setAttribute('aria-current',section===value?'page':'false')
 }
 document.body.dataset.screen=state.screen
 if(previous&&previous!==state.screen&&main.firstElementChild)reveal(main)
}
export function preparedPlan(index){
 const base=prepared[index]
 return {...base,ids:base.ids.map(activeMove).filter(i=>!state.prefs.personal?.[i]?.skip),tint:index}
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
function reveal(element) {
  if (reducedMotion.matches) return
  element.animate([{opacity:.48},{opacity:1}],{duration:135,easing:'cubic-bezier(.2,.7,.25,1)'})
}

export function planLink(i,saved=false){
 return `data-plan="${saved?'saved':'prepared'}-${i}" onclick="${saved?'selectSaved':'selectPrepared'}(${i})"`
}
export function openMenu() {
  panel('Bewegraum', [
    ['Heute','home()'],['Routinen','routines()'],['Übungen','browse()'],
    ['Verlauf','showHistory()'],['Einstellungen','settings()'],['Profile','chooseProfile()']
  ].map(([name,action])=>`<button class="route" onclick="dlg.close();${action}">${name}</button>`).join(''))
}

function metrics(plan, equipmentVisible=false) {
  const parts = [duration(plan),countLabel(plan.ids.length)]
  if (equipmentVisible) parts.push(supplies(plan).split(' · ').join(', '))
  return `<div class="metrics">${parts.map(part=>`<span>${htmlText(part)}</span>`).join('')}</div>`
}
export function planCard(plan) {
  return `<article class="sessionCard option">
    <div><h3>${htmlText(plan.name)}</h3>${metrics(plan)}</div>
    <button class="cardLink" ${planLink(plan.tint)} aria-label="${htmlText(plan.name)} ansehen">${icon('right')}</button>
  </article>`
}

export function home() {
  const returning = state.screen==='today'||(state.screen==='overview' && overviewReturn==='today') || (state.screen==='learn' && learnReturn==='today')
  const lastKey = state.sessions[state.selected]?.key
  leaveScreen('today')
  state.sessions = templates.map((_,i)=>({
    key:'prepared-'+i, plan:preparedPlan(i)
  })).filter(s=>s.plan.ids.length)
  const saved = state.prefs.routines?.findIndex(r=>r.name===state.prefs.pinned)
  if (saved>=0 && availablePlan(state.prefs.routines[saved])) state.sessions.unshift({key:'saved-'+saved,plan:state.prefs.routines[saved]})
  if (state.started && state.queue[state.pos]) {
    const plan = currentPlan()
    const match = state.sessions.find(s=>s.plan.name===plan.name && s.plan.ids.join()===plan.ids.join())
    if (match) Object.assign(match,{key:'resume',plan})
    else state.sessions.unshift({key:'resume',plan})
  }
  if (!state.sessions.length) {
    main.innerHTML = '<section class="completion"><h1>Keine Übungen ausgewählt</h1><button class="primary" onclick="adjustments()">Übungen auswählen</button></section>'
    return
  }
  main.innerHTML = `<section class="today" aria-label="Heute">
    <div class="summary">
      <div class="current" aria-live="polite" aria-atomic="true">
        <h1><button class="switch" onclick="chooseSession()" aria-haspopup="dialog" title="Routine wechseln"><span></span>${icon('down')}</button></h1>
        <div class="details"></div>
      </div>
      <div class="entry">
        <button class="primary" onclick="startSelected()"></button>
      </div>
    </div>
    <section class="sequence" aria-labelledby="sequenceTitle"></section>
  </section>`
  const target = returning && lastKey ? lastKey : 'resume'
  selectSession(Math.max(0,state.sessions.findIndex(s=>s.key===target)))
}

export function chooseSession() {
  panel('Routine wechseln',`<div class="sessionChoices">${state.sessions.map(({plan,key},n)=>
    `<button class="route" aria-pressed="${n===state.selected}" onclick="dlg.close();selectSession(${n})">
      <div>${htmlText(plan.name)}${key==='resume'?' · Pausiert':''}${metrics(plan)}</div>
      ${n===state.selected?icon('check'):''}
    </button>`).join('')}</div>
    <button class="textAction" onclick="routines()">Alle Routinen ${icon('arrow')}</button>`)
  document.body.classList.add('sessionMenu')
}

export function selectSession(index) {
  const changing = index!==state.selected && $('.sequence').hasChildNodes()
  state.selected = index
  const {plan,key} = state.sessions[index]
  const resume = key==='resume'
  const seconds = resume?state.queue.slice(state.pos).reduce((s,q)=>s+q.rest+q.sec,0)-state.elapsed/1000:null
  const current = resume ? state.queue[state.pos].index : -1
  $('.switch span').textContent = plan.name
  $('.switch').setAttribute('aria-label',plan.name+' · Routine wechseln')
  $('.details').innerHTML = `
    <span>${icon('clock')}${resume?minutes(seconds)+' übrig':duration(plan)}</span>
    <span>${icon('layers')}${htmlText(supplies(plan).split(' · ').join(', '))}</span>`
  $('.entry .primary').innerHTML = icon('play')+(resume?'Fortsetzen':'Training starten')
  $('.sequence').innerHTML = `<div class="sequenceHeading">
    <h2 id="sequenceTitle">${resume?'Pausiert bei Übung '+(current+1)+' von '+state.ids.length:countLabel(plan.ids.length)}</h2>
    <button class="textAction editPlan" data-plan="${key}" onclick="${resume?'resumeWorkout();pauseOptions()':'viewSession()'}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.65" aria-hidden="true"><path d="m3 21 1.3-5L17 3.3a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L8 19.8zM15 5.3l3.8 3.8"/></svg>
      ${resume?'Optionen':'Anpassen'}
    </button>
    </div>
    <ol class="trainingList">${plan.ids.map((id,n)=>`
      <li>
        <button class="exerciseLink" onclick="previewStep(${n})" data-index="${n}"
          ${n===current?'aria-current="step"':''}>
          ${poseSymbol(id)}
          <span class="moveName">${htmlText(moves[id].name)}</span>
          <span class="amount">${dose(planMove(plan,n))}</span>
          ${icon('right')}
        </button>
      </li>`).join('')}
    </ol>`
  if (changing) {
    reveal($('.current'))
    reveal($('.sequence'))
  }
  bindKeys()
}
export function startSelected() {
  const {plan,key} = state.sessions[state.selected]
  if(key==='resume')resumeWorkout(true)
  else startDraft(false,false,plan)
}
export function viewSession() {
  const {plan,key} = state.sessions[state.selected]
  openPlan(structuredClone(plan),key)
}

// A preview from today's list returns to the same exercise in the plan.
export function previewStep(n) {
  learnReturn = 'today'
  state.learning = {...planMove(state.sessions[state.selected].plan,n),phase:0,side:'',planIndex:n}
  showLearning()
}
export function selectPrepared(i){openPlan(preparedPlan(i),'prepared-'+i)}
export function selectSaved(i){if(!availablePlan(state.prefs.routines[i]))return;openPlan(structuredClone(state.prefs.routines[i]),'saved-'+i)}
function openPlan(plan,origin){
 overviewOrigin=origin
 overviewReturn=state.screen==='today'?'today':'routines'
 state.draft=plan
 overview()
}
export function backFromOverview(){
 if(overviewReturn==='today')home()
 else routines()
 restoreChoice($('[data-plan="'+overviewOrigin+'"]'))
}
export function backFromLearning(){
 if(learnReturn==='today'){
  const index=state.learning.planIndex
  home()
  const row=$('.exerciseLink[data-index="'+index+'"]')
  row?.scrollIntoView({block:'nearest'})
  restoreChoice(row)
  return
 }
 if(learnReturn==='overview'){
  overview()
  if(state.learning.fromRow)restoreChoice($('.planExercise[data-index="'+state.learning.planIndex+'"]'))
 }else{
  browse()
  restoreChoice($('.tile[data-move="'+state.learning.i+'"] .card'))
 }
}
export function removeDraft(n){
 state.draft.ids.splice(n,1)
 state.draft.amounts?.splice(n,1)
 overview()
}
export function changeDraft(n,id){
 if(id!==state.draft.ids[n]){
  state.draft.ids[n]=id
  if(state.draft.amounts)state.draft.amounts[n]=null
 }
 dlg.close()
 overview()
}
export function overview(){
 leaveScreen('overview')
 const disabled=state.draft.ids.length?'':'disabled'
 main.innerHTML=`<section class="overview">
  <button class="textAction back" onclick="backFromOverview()">${icon('left')} ${overviewReturn==='today'?'Heute':'Routinen'}</button>
  <div class="overviewHero">
   <div>
    <h1>${htmlText(state.draft.name)}</h1>
    ${state.draft.description?`<p class="featureInfo">${htmlText(state.draft.description)}</p>`:''}
    ${metrics(state.draft,true)}
    <div class="actions">
     <button class="primary" ${disabled} onclick="startDraft()">${icon('play')} Session starten</button>
     <button class="secondary" ${disabled} onclick="learnPlan(0)">Übungen kennenlernen</button>
    </div>
    <button class="textAction tvLink" ${disabled} onclick="startDraft(true)">${icon('tv')} Auf TV starten</button>
   </div>
  </div>
  <div class="steps">
  <div class="sectionHeading">
   <h2>Dein Ablauf</h2>
   <button class="textAction" onclick="editor(-1,draft)">${icon('plus')} Als Routine speichern</button>
  </div>
  <p class="small">Änderungen gelten nur für diese Session.</p>
  <div class="planList">${state.draft.ids.map((id,n)=>`
   <article class="planRow">
    <button class="planExercise" onclick="learnPlan(${n},true)" data-index="${n}">
     <span class="stepNumber">${n+1}</span><span class="miniArt">${thumbnail(id)}</span>
     <span>${htmlText(moves[id].name)}<small>${dose(planMove(state.draft,n))}${moves[id].equipment.length?' · '+htmlText(equipmentLabel(id)):''}</small></span>
    </button>
    <div class="rowActions">
     <button class="textAction" onclick="adjustDraft(${n})">Anpassen</button>
     ${pairFor(id)?`<button class="textAction" onclick="replaceDraft(${n})">Ersetzen</button>`:''}
     <button class="round" aria-label="${htmlText(moves[id].name)} entfernen" onclick="removeDraft(${n})">${icon('close')}</button>
    </div>
   </article>`).join('')}
  </div>
  ${disabled?'<p class="empty">Keine Übungen ausgewählt. Wähle eine andere Routine oder erstelle eine eigene.</p>':''}
  </div>
 </section>`
}
function amountForm(m,help,onSave){
 dlg.close()
 panel(htmlText(m.name),`<form id="doseForm">
  <label>${m.p?'Wiederholungen':'Sekunden'}${m.side?' je Seite':''}
   <input id="amount" type="number" min="${m.p?1:5}" max="${m.p?50:300}" required value="${m.n}">
  </label>
  <p class="small">${help}</p><button class="primary">Übernehmen</button>
 </form>`)
 if(state.usingKeys)$('#amount').select()
 $('#doseForm').onsubmit=e=>{
  e.preventDefault()
  const n=Number($('#amount').value)
  dlg.close()
  onSave(n)
 }
}
export function setAmount(plan,index,n){
 plan.amounts??=plan.ids.map(()=>null)
 plan.amounts[index]=n
}
export function adjustDraft(n){
 const m=planMove(state.draft,n)
 amountForm(m,'Die Änderung gilt nur für diese Session.',value=>{
  setAmount(state.draft,n,value)
  overview()
  restoreChoice($('.planRow:nth-child('+(n+1)+') .rowActions button'))
 })
}
export function replaceDraft(n){
 const id=state.draft.ids[n]
 panel('Übung ersetzen',`<div class="choices">
  ${pairFor(id).map(i=>`<button class="choice" aria-pressed="${i===id}" onclick="changeDraft(${n},${i})">
   <span class="thumb">${thumbnail(i)}</span>${htmlText(moves[i].name)}
   <span class="small">${i===id?'Im Ablauf':htmlText(equipmentLabel(i)||'Ohne Zubehör')}</span>
  </button>`).join('')}
 </div>`)
}
export function startDraft(tv=false,confirmed=false,plan=state.draft){
 if(!plan?.ids.length)return
 if(state.started&&state.queue[state.pos]&&!confirmed){
  panel('Neues Training starten?',`<p>Dein pausiertes Training wird beendet. Bereits abgeschlossene Intervalle bleiben im Verlauf.</p>
   <button class="primary" id="replaceSession">Neue Session starten</button>
   <button class="textAction" onclick="dlg.close();resumeWorkout()">Training fortsetzen</button>`)
  $('#replaceSession').onclick=()=>{dlg.close();startDraft(tv,true,plan)}
  return
 }
 // Freeze amounts before starting so changes to defaults cannot affect this session.
 state.routine=structuredClone(plan)
 state.routine.amounts=state.routine.ids.map((_,n)=>planMove(plan,n).n)
 state.single=null;state.block=-1
 window.scrollTo(0,0)
 reset(true)
 if(tv)enterTV()
}
export function resumeWorkout(play=false){
 stopPreview()
 dlg.close()
 state.slow=state.demo=false
 state.angle=null
 state.preview=Math.max(0,state.elapsed/1000-state.queue[state.pos].rest)
 document.body.className=''
 if(play)toggle()
 else render()
 window.scrollTo(0,0)
}
export function learnPlan(n,fromRow=state.screen==='learn'&&state.learning.fromRow){
 learnReturn='overview'
 state.learning={...planMove(state.draft,n),phase:0,side:'',planIndex:n,fromRow}
 showLearning()
}
export function learnExercise(i){
 learnReturn='library'
 state.learning={...customMove(i),phase:0,side:''}
 showLearning()
}
function showLearning(){
 leaveScreen('learn')
 state.angle=null;state.preview=0;state.demo=true;state.slow=false
 renderLearning()
}
export function learnAlternative(){
 const id=pairFor(state.learning.i)?.find(i=>i!==state.learning.i)
 if(id==null)return
 const item=learnReturn==='overview'&&state.draft.ids[state.learning.planIndex]===id?planMove(state.draft,state.learning.planIndex):customMove(id)
 state.learning={...state.learning,...item,phase:0,side:''}
 showLearning()
}
export function renderLearning(){
 const m=state.learning,fromPlan=learnReturn==='overview'
 const next=fromPlan&&m.planIndex+1<state.draft.ids.length
 main.innerHTML=`<section class="learnPage">
  <button class="textAction" onclick="backFromLearning()">${icon('left')} ${fromPlan?'Zur Session':learnReturn==='today'?'Heute':'Alle Übungen'}</button>
  <div class="learningLayout${!m.motion&&!m.image?' instructionsOnly':''}">
   <div>
    ${m.motion?`<div class="learnScene">
     ${mediaElement(m)}
     <div class="rail">
      ${viewMenu()}
      ${btn(state.demo?'pause':'play','Vorschau umschalten','demo=!demo;renderLearning()')}
     </div>
    </div>
    <p class="small center">Vorschau · ${state.engine?'<span class="keyNote">Pfeiltasten oder </span>Ziehen zum Drehen · ':''}${state.slow?'Halbes':'Normales'} Tempo</p>`:mediaElement(m)}
    ${m.phases.length?`<div class="phaseSelect">${m.phases.map(({name},i)=>`<button aria-pressed="${m.phase===i}" onclick="learning.phase=${i};preview=0;renderLearning()">${htmlText(name)}</button>`).join('')}</div>`:''}
   </div>
   <div class="learningText">
    <h1>${htmlText(m.name)}</h1>
    <p class="small">${dose(m)}${m.equipment.length?' · '+htmlText(equipmentLabel(m.i)):''}</p>
    <ol>${exerciseTips(m).map(t=>'<li>'+htmlText(t)+'</li>').join('')}</ol>
    <div class="actions">
     <button class="primary" onclick="tryLearning()">Ausprobieren ${icon('play')}</button>
     <button class="secondary" onclick="addLearning()">Zur Routine hinzufügen</button>
    </div>
    ${fromPlan?`<button class="textAction nextLearn" onclick="${next?'learnPlan('+(m.planIndex+1)+')':'overview()'}">${next?'Nächste Übung':'Zum Ablauf'} ${icon('right')}</button>`:''}
    ${pairFor(m.i)?`<button class="textAction learnAlt" onclick="learnAlternative()">Alternative kennenlernen ${icon('right')}</button>`:''}
    ${fromPlan&&state.draft.ids[m.planIndex]!==m.i?`<button class="textAction" onclick="changeDraft(${m.planIndex},${m.i})">Für diese Session übernehmen</button>`:''}
    ${muscleMap(m.i)}
   </div>
  </div>
 </section>`
 if(m.motion)bindScene()
 paintLearning()
 syncPlayback()
 bindKeys()
}
export function paintLearning(){if(state.screen==='learn'&&$('.art'))display(state.learning,state.preview/(state.learning.p||5))}
export function visualMove(){return state.screen==='learn'?state.learning:state.queue[state.pos]}
export function repaint(){if(state.screen==='learn')paintLearning();else if(!state.lib&&$('.time'))paint()}
export function tryLearning(){
 const plan={name:state.learning.name,ids:[state.learning.i],amounts:[state.learning.n]}
 if(learnReturn==='overview')plan.returnTo=structuredClone(state.draft)
 startDraft(false,false,plan)
}
export function addLearning(){
 const i=state.learning.i
 panel('Zur Routine hinzufügen',`${(state.prefs.routines||[]).map((r,n)=>`<button class="route" onclick="dlg.close();editor(${n},null,${i})">${htmlText(r.name)}</button>`).join('')}
  <button class="primary" onclick="dlg.close();editor(-1,{name:'',ids:[${i}],amounts:[${state.learning.n}]})">Neue Routine</button>`)
}
export function pauseOptions(){
 const q=state.queue[state.pos]
 panel('Training pausiert',`<p>${htmlText(q.name)}</p>
  <button class="primary" onclick="dlg.close();toggle()">Weitertrainieren</button>
  <button class="route" onclick="dlg.close();repeatCue()">Anleitung anhören</button>
  <button class="route" onclick="editActiveDose()">Diese Übung anpassen</button>
  ${pairFor(q.i)?'<button class="route" onclick="dlg.close();replaceActive()">Übung ersetzen</button>':''}
  <button class="route" onclick="dlg.close();skipExercise()">Diese Übung überspringen</button>
  <button class="route" onclick="browse()">Übungen ansehen</button>
  <button class="route" onclick="dlg.close();finishEarly()">Training beenden</button>`)
}
export function repeatCue(){
 const q=state.queue[state.pos]
 say([q.name,q.label,...exerciseTips(q)].filter(Boolean).join('. '),true)
}
export function skipExercise(){
 const index=state.queue[state.pos].index
 let n=state.pos
 while(state.queue[n]?.index===index)n++
 go(n)
}
export function editActiveDose(){
 const q=state.queue[state.pos]
 amountForm(q,'Gilt für die verbleibenden Intervalle dieser Übung. Das aktuelle Intervall beginnt neu.',n=>{
  for(let j=state.pos;j<state.queue.length&&state.queue[j].index===q.index;j++){
   state.queue[j].n=n
   state.queue[j].sec=n*(q.p||1)
  }
  if(state.routine)setAmount(state.routine,q.index,n)
  state.elapsed=state.preview=0
  checkpoint()
  render()
 })
}
export function replaceActive(){
 const q=state.queue[state.pos],id=pairFor(q.i)?.find(i=>i!==q.i)
 if(id==null)return
 pause()
 const m=customMove(id)
 // Supported pairs have identical side and phase patterns. Keep earlier sets intact.
 for(let j=state.pos;j<state.queue.length&&state.queue[j].index===q.index;j++){
  const {side,sets,phase,set,round}=state.queue[j]
  const label=intervalLabel({...m,sets,round},side,phase,set)
  Object.assign(state.queue[j],m,{side,sets,label})
 }
 if(state.routine){
  state.routine.ids[q.index]=id
  setAmount(state.routine,q.index,m.n)
 }
 state.ids[q.index]=id
 state.elapsed=state.preview=0
 state.angle=null
 checkpoint()
 render()
}
export function finishEarly(){pause();state.pos=state.queue.length;forgetSession();render()}
export function completion(){
 state.screen='complete';state.lib=false;tabs()
 document.body.className=''
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 window.scrollTo(0,0)
 main.innerHTML=`<section class="completion">
  <div class="completionMark">${icon('check')}</div>
  <p class="eyebrow">${htmlText(currentPlan().name)}</p>
  <h1>${state.session&&state.stored?'Training gespeichert':'Training beendet'}</h1>
  <p>${state.session?sessionText(state.session):'Keine abgeschlossenen Intervalle.'}</p>
  ${state.session&&!state.stored?'<p role="status">Der Verlauf ist nur bis zum Neuladen verfügbar.</p>':''}
  ${feedback()}
  <div class="actions">
   ${state.routine?.returnTo?'<button class="primary" onclick="draft=routine.returnTo;overview()">Zur Session</button>':'<button class="primary" onclick="pinCurrent()">Diese Routine merken</button>'}
   <button class="secondary" onclick="home()">Zurück zu Heute</button>
  </div>
  <button class="textAction editAgain" onclick="editor(-1,currentPlan())">Für nächstes Mal anpassen ${icon('right')}</button>
 </section>`
 say('Training beendet')
}
export function currentPlan(){
 if(state.routine)return structuredClone(state.routine)
 return {name:state.single!==null?moves[state.single].name:blocks[state.block]||'Mein Training',ids:[...state.ids]}
}
export function pinCurrent(){
 const plan=currentPlan()
 const existing=state.prefs.routines?.find(r=>r.name===plan.name&&r.ids.length===plan.ids.length&&
  r.ids.every((id,i)=>id===plan.ids[i]&&planMove(r,i).n===planMove(plan,i).n))
 if(existing){state.prefs.pinned=existing.name;save();home()}
 else editor(-1,plan,null,true)
}
export function bootExperience(){
 state.sessions=[];state.selected=0
 state.draft=state.learning=overviewOrigin=null;state.moveQuery='';overviewReturn='routines'
 if(!restoreSession()){
  state.started=state.run=state.demo=false
  state.session=null
  state.queue=[];state.ids=[]
  state.pos=state.elapsed=state.preview=0
 }
 home()
}

export function init(){
 state.screen='today'
 state.draft=null
 state.learning=null
 state.sessions=[]
 state.selected=0
}
