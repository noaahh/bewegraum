import {state} from '../state.js'
import {activeMove, blocks, exerciseTips, moveList, moves, pairs, programMoves, regions} from '../data.js'
import {holds} from '../scene/rig.js'
import {bindLibrary, bindScene, display, mediaElement, stopPreview, thumbnail, viewMenu} from '../scene/viewer.js'
import {coaching} from './cues.js'
import {dueLine, introduction, lineAt, restart, restTime, speak} from './voice.js'
import {profileBadge, profileKey} from './profiles.js'
import {alternativeButton, customMove, guide, recordInterval} from './extras.js'
import {htmlText, routines} from './routines.js'
import {libraryFilters, muscleMap} from './muscles.js'
import {checkpoint, countdown, enableTone, forgetSession} from './session.js'
import {bootExperience, completion, countLabel, dose, home, leaveScreen, navState, overview, paintLearning, planMove, supplies} from './experience.js'
import {bindKeys, focusChoice, onKey} from './keys.js'

export const $=q=>document.querySelector(q),main=$('main'),dlg=$('dialog')
const paths={
 sun:'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
 grid:'M3 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2zM14 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2zM3 16q0-2 2-2h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2zM14 16q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2z',
 layers:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 arrow:'M4 12h16m-7-7 7 7-7 7',
 plus:'M5 12h14M12 5v14',
 check:'M4 12l6 6L21 6',
 tv:'M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2zM8 21h8',
 info:'M12 11v6m0-10v.3M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',clock:'M12 7v5l4 2 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',config:'M3 6h4m4 0h10M3 17h10m4 0h4M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',play:'M6 4L19 12 6 20Z',pause:'M6 5h3v14H6zM15 5h3v14h-3z',next:'M5 5l10 7-10 7zM19 5v14',prev:'M19 5L9 12l10 7zM5 5v14',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',close:'M6 6l12 12M6 18L18 6',down:'M6 9l6 6 6-6'}
export const icon=k=>`<svg viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true" stroke-width="1.7" fill="${['play','pause','prev','next'].includes(k)?'currentColor':'none'}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
export const btn=(k,title,action)=>`<button class="round" aria-label="${title}" title="${title}" onclick="${action}">${icon(k)}</button>`
let last=0
export function loadPrefs(){
 const prefs={voice:true,rest:8}
 try{
  const saved=JSON.parse(localStorage.getItem(profileKey('laufraum')))||{}
  const keys=['voice','explain','rest','short','breathe','personal','routines','countdown','cameraMotion','writtenSteps','shortcuts','pinned']
  for(const key of [...keys,...pairs.map(([base])=>base)]){
   if(saved[key]!==undefined)prefs[key]=saved[key]
  }
 }catch{}
 return prefs
}
export function save(){try{localStorage.setItem(profileKey('laufraum'),JSON.stringify(state.prefs))}catch{}}
export function sound(toggle=true){if(toggle){state.prefs.voice=!state.prefs.voice;save();say(state.prefs.voice?'Ton an':'')}let b=$('#audio');b.innerHTML=icon(state.prefs.voice?'sound':'mute');b.title=state.prefs.voice?'Ton ausschalten':'Ton einschalten';b.setAttribute('aria-label',b.title)}
export function say(text,requested=false){if(window.speechSynthesis)speak(requested||state.prefs.voice?text:'',true)}
export function build(){
state.ids=state.single!==null?[state.single]:state.routine?[...state.routine.ids]:programMoves.filter(m=>state.block<0||state.block===m.b).map(m=>activeMove(m.i)).filter(i=>!state.prefs.personal?.[i]?.skip)
state.queue=[]
state.ids.forEach((i,index)=>{
let m=state.routine?planMove(state.routine,index):customMove(i)
const rounds=state.ids.filter(id=>id===i).length
m.round=rounds>1?'Runde '+state.ids.slice(0,index+1).filter(id=>id===i).length+'/'+rounds:''
for(let set=1;set<=m.sets;set++)for(const side of m.side?['Links','Rechts']:['']){
 const again=state.queue.some(q=>q.i===i)
 for(let phase=0;phase<(m.phases.length||1);phase++){
  const label=intervalLabel(m,side,phase,set)
  const rest=phase?0:restTime(m,again,!state.queue.length)
  state.queue.push({...m,index,phase,set,side,label,rest,again})
 }
}
})
}
export function intervalLabel(m,side,phase,set){
 return [side,m.round,m.phases[phase]?.name,m.sets>1?'Satz '+set+'/'+m.sets:''].filter(Boolean).join(' · ')
}
export const fmt=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
function card(i){
 const m=customMove(i),opt=state.prefs.personal?.[i]
 return `<article class="tile" data-move="${i}"><button class="card" onclick="openMove(${i})"><div class="thumb">${thumbnail(i)}</div><div class="caption">${htmlText(m.name)}<div class="small">${dose(m)}${opt?.hard?' · Schwer':''}${opt?.skip?' · Ausgelassen':''}</div></div></button><button class="customize" title="Übung anpassen" aria-label="${htmlText(m.name)} anpassen" onclick="editMove(${i},false,true)">${icon('config')}</button>${alternativeButton(i)}</article>`
}
export function tabs(){navState();queueMicrotask(bindKeys)}
export function browse(){
 leaveScreen('library')
 main.innerHTML=`<section class="dashboard">
  <div class="pageHeading"><h1>Übungen</h1></div>
  <div class="libraryToolbar">
   <label class="find"><input id="findMove" aria-label="Übung suchen" type="search" placeholder="Name oder Körperbereich"><kbd aria-hidden="true">/</kbd></label>
   <label>Bereich <select aria-label="Bereich" onchange="filter=+this.value;filterMoves()">${libraryFilters()}</select></label>
   <span class="small" role="status"></span>
  </div>
  <p class="touchHint small">Für eine Vorschau gedrückt halten.</p>
  <div class="grid"></div>
 </section>`
 const field=$('#findMove')
 field.value=state.moveQuery
 field.oninput=()=>{state.moveQuery=field.value;filterMoves()}
 field.onkeydown=e=>searchKey(e,'.card')
 filterMoves()
}

export function filterMoves(){
 stopPreview()
 const list=moveList.filter(m=>(state.filter<0||m.b===state.filter||m.targets.includes(state.filter-blocks.length))&&matchesMove(m,state.moveQuery))
 $('.libraryToolbar .small').textContent=countLabel(list.length)
 $('.grid').innerHTML=list.map(m=>card(m.i)).join('')||'<p class="empty">Keine passende Übung gefunden.</p>'
 bindLibrary()
 bindKeys()
}
export function matchesMove(m,query){
 return (m.name+' '+m.targets.map(n=>regions[n]).join(' ')).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
}
export function searchKey(e,selector){
 if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.key==='Enter'||e.key==='ArrowDown'){
  e.preventDefault()
  if(e.key==='Enter')$(selector)?.click()
  else focusChoice($(selector))
 }
}
export function solo(i){state.routine=null;state.single=i;reset();window.scrollTo(0,0)}
export function reset(autoplay=false){
 state.screen='workout';state.session=null;state.started=state.lib=false;forgetSession();pause();build()
 if(!autoplay||!state.queue.length)return go(0)
 state.angle=null;state.pos=state.elapsed=state.preview=0
 toggle()
}
export function jump(j){go(state.queue.findIndex(q=>q.index===j));$('.player').scrollIntoView({block:'nearest'})}
export function go(n){state.angle=null;state.pos=Math.max(n,0);state.elapsed=0;state.preview=0;state.demo=state.run||!state.started;last=performance.now();render();if(!state.queue[state.pos])forgetSession();else checkpoint();if(state.run)cue()}
function cue(){let q=state.queue[state.pos];if(!q)return
restart()
if(state.elapsed<q.rest*1000){
 const previous=state.queue[state.pos-1]
 say([previous&&!previous.p&&!state.elapsed?'Und lösen.':'',...introduction(q,q.again,q.side,previous?.i===q.i)])
}else say(q.rest?'':[q.phase?'':q.name+'.',q.label&&q.label+'.'])}
// Speaks the form cues and encouragement of the running interval.
function coach(q){
 const t=state.elapsed/1000-q.rest
 if(t<0||!state.prefs.voice||!window.speechSynthesis)return
 const line=dueLine(q,t)
 if(line)speak([line.at||!q.rest?'':'Los.',line.text])
}
let lock;async function awake(){if(!state.run||!navigator.wakeLock||lock)return;try{lock=await navigator.wakeLock.request('screen');lock.onrelease=()=>lock=null;if(!state.run)lock.release()}catch{}}

export function pause(){if(state.run)checkpoint();state.run=false;lock?.release();say('')}
export function toggle(){
 const focused=state.usingKeys&&document.activeElement?.matches('.controls .primary')
 if(state.run){pause();state.demo=false}
 else{
  state.slow=false;state.run=state.started=state.demo=true
  enableTone();checkpoint();awake();last=performance.now()
  if(!state.elapsed||state.elapsed<state.queue[state.pos].rest*1000)cue()
 }
 render()
 if(focused)$('.controls .primary')?.focus({preventScroll:true})
}
export function focusMode(){if(document.body.classList.contains('tv')){document.body.className='';if(document.fullscreenElement)document.exitFullscreen()}else document.body.classList.toggle('focus');window.scrollTo(0,0);render()}
export function render(){
 stopPreview()
 state.screen='workout';state.lib=false;tabs()
 const q=state.queue[state.pos]
 if(!q&&!state.ids.length){
  pause();document.body.className=''
  main.innerHTML='<div class="done"><h2>Keine Übungen ausgewählt</h2><button onclick="adjustments()">Meine Übungen</button><button onclick="settings()">Programm ändern</button></div>'
  return
 }
 if(!q){pause();completion();return}
 const focus=document.body.classList.contains('focus')
 const next=state.queue[state.pos+1]
 const nextText=next?[next.name,next.label].filter(Boolean).join(' · '):'Ende der Session'
 const action=state.run?'Pause':state.started?'Fortsetzen':state.single!==null?'Übung starten':'Training starten'
 const position=`<button class="position" onclick="sequence()" aria-label="Trainingsablauf anzeigen"><span></span>${icon('down')}</button>`
 const title=`<h2>${htmlText(q.name)}</h2>`
 const instruction=`<button class="instruction${q.voice?' spoken':''}" onclick="instructions()" title="Anleitung anzeigen"><span class="cue"></span>${icon('info')}</button>`
 const guide='<div id="guide"><i></i><span></span></div>'
 const timer=`<div class="timer">
   <div class="time"></div><div class="small" id="status"></div>
   ${focus?'':guide}
   <div class="bar"><div></div></div>
   <div class="controls">
    ${btn('prev','Zurück','go(pos-1)')}
    <button class="primary ${state.run?'':'play'}" aria-label="${action}" title="${action}" onclick="toggle()">${icon(state.run?'pause':'play')}</button>
    ${btn('next','Weiter','go(pos+1)')}
   </div>
  </div>`
 const skip=q.caution?`<button class="skip" onclick="skipExercise()">${htmlText(q.name)} auslassen</button>`:''
 const reading=state.prefs.writtenSteps||(!q.motion&&!q.image)
 const scene=`<div class="scene${reading?' reading':''}">
   ${mediaElement(q)}
   <div class="rail">
    ${q.motion?viewMenu():''}
    ${q.motion&&!state.started?btn(state.demo?'pause':'play',state.demo?'Vorschau anhalten':'Vorschau abspielen','demo=!demo;render()'):''}
    ${btn(focus?'close':'expand','Fokusansicht umschalten','focusMode()')}
   </div>
   <ol ${reading?'':'hidden'}>${exerciseTips(q).map(t=>'<li>'+htmlText(t)+'</li>').join('')}</ol>
   ${q.motion&&state.engine&&!focus?'<span class="rotate">Ziehen zum Drehen</span>':''}
  </div>`
 if(focus){
  main.innerHTML=`<div class="player">${position}${title}${scene}${instruction}${skip}${guide}${timer}</div>`
 }else{
  main.innerHTML=`<div class="player training">
   ${scene}
   <div class="trainingControls">
    <div class="trainingTop">
     ${position}
     <button class="options" onclick="pauseOptions()" aria-label="Training anpassen oder beenden">${icon('config')} Optionen</button>
    </div>
    <div class="progress" role="img" aria-label="Übung ${q.index+1} von ${state.ids.length}">
     ${state.ids.map((_,i)=>`<i class="${i<q.index?'past':i===q.index?'current':''}"></i>`).join('')}
    </div>
    ${title}${instruction}${skip}${timer}
    <button class="upNext" onclick="sequence()" aria-label="Ablauf anzeigen">
     ${next?`<span class="miniArt">${thumbnail(next.i)}</span>`:icon('check')}
     <span><small>${next?'Als Nächstes':'Letztes Intervall'}</small>${htmlText(nextText)}</span>
     ${icon('list')}
    </button>
   </div>
  </div>`
 }
 if(q.motion)bindScene()
 paint()
 syncPlayback()
}
export function panel(title,html){stopPreview();
 document.body.classList.remove('sessionMenu')
 if(state.run)toggle()
 dlg.innerHTML=`<div class="row"><h3 id="panelTitle">${title}</h3>${btn('close','Schließen','dlg.close()')}</div>${html}`
 dlg.showModal()
 dlg.scrollTop=0
}
export function instructions(){
 panel(htmlText(state.queue[state.pos].name),'<ol>'+main.querySelector('ol').innerHTML+'</ol>'+muscleMap(state.queue[state.pos].i)+'<p class="small">Ruhig atmen. Dehnung nie erzwingen. Bei Zwicken im Knie oder an der Achillessehne sofort stoppen.</p><button class="skip" onclick="editActiveDose()">Übung anpassen</button>'+alternativeButton(state.queue[state.pos].i))
}
export function sequence(){
 const total=state.queue.reduce((n,q)=>n+q.rest+q.sec,0)
 panel(state.single!==null?'Einzeltraining':state.routine?htmlText(state.routine.name):'Mobility & Prehab',`<p class="small">${fmt(total)} min · ${state.ids.length} ${state.ids.length===1?'Übung':'Übungen'}</p>
 <div class="row"><button class="skip" onclick="dlg.close();settings()">Einstellungen</button><button class="skip" onclick="routines()">Meine Routinen</button></div>
 ${state.ids.map((id,j)=>`<button class="route ${j===state.queue[state.pos].index?'current':''}" onclick="dlg.close();jump(${j})"><span>${j+1}</span>${htmlText(moves[id].name)}</button>`).join('')}
 <p class="small">${htmlText(supplies({ids:state.ids}))}. Bei Kraftübungen 2–3 Wiederholungen in Reserve lassen.</p>`)
}
// Native close releases the input immediately. Keep the content through the
// short CSS exit, unless another menu has already taken over the dialog.

export function updateText(el,text){if(el.textContent!==text)el.textContent=text}
export function paint(){
let q=state.queue[state.pos],t=state.elapsed/1000-q.rest,prep=state.started&&t<0,d=prep?-t:q.sec-Math.max(0,t),rep=q.p?Math.floor(Math.max(t,0)/q.p)+1:0
updateText($('.time'),fmt(Math.ceil(d)))
updateText($('#status'),[state.started&&!state.run?'Pausiert':'',q.voice?q.label:q.label.replace(/^(Links|Rechts)( · )?/,''),rep?(prep||!state.started?q.n+' Wdh.':rep+' / '+q.n+' Wdh.'):''].filter(Boolean).join(' · '))
$('.bar div').style.transform='scaleX('+Math.max(0,Math.min(1,1-d/(prep?q.rest:q.sec)))+')'
let cycle=(state.run&&t>=0?t:state.preview)/(q.p||5)
guide(q,t,prep,d,cycle)
let instruction=state.run&&!prep&&q.voice?lineAt(q,t).text:coaching(q,cycle)
if(state.run&&!prep&&state.prefs.breathe!==false&&q.breathing==='synced'&&!$('#guide').classList.contains('upcoming'))instruction=instruction.replace(/(Ein|Aus)atmen · /,'')
updateText($('.cue'),instruction)
// Held stretches move in during the pause and are in place when the clock starts.
if(!document.hidden&&q.motion&&!state.prefs.writtenSteps)display(q,state.run&&holds(q.motion.rig)?state.elapsed/1000/(q.p||5):cycle)
}
// Sync demonstrations to the display. Background workouts still need a clock
// when the browser suspends animation frames.
let playbackFrame,backgroundTimer
export function syncPlayback(){
 cancelAnimationFrame(playbackFrame)
 clearTimeout(backgroundTimer)
 if(!state.run)last=performance.now()
 scheduleFrame()
}
function playing(){
 return state.demo&&!dlg.open&&(state.screen==='learn'&&state.learning.motion||state.screen==='workout'&&!!state.queue[state.pos])
}
function scheduleFrame(){
 if(!playing())return
 if(!document.hidden)playbackFrame=requestAnimationFrame(advance)
 else if(state.run)backgroundTimer=setTimeout(advance,200)
}
function advance(){
 if(!playing())return
 scheduleFrame()
 const now=performance.now(),delta=now-last
 if(!document.hidden&&delta<32)return
 last=now
 state.preview+=delta/1000*(state.slow&&!state.run?.5:1)
 if(state.screen==='learn'){paintLearning();return}
 if(state.run){
  const q=state.queue[state.pos],before=state.elapsed
  state.elapsed+=delta
  countdown(q,before,state.elapsed)
  if(state.elapsed>=(q.rest+q.sec)*1000){recordInterval(q);go(state.pos+1);return}
  if(Math.floor(before/1000)!==Math.floor(state.elapsed/1000))checkpoint()
  coach(q)
  if(state.elapsed>=q.rest*1000)state.preview=state.elapsed/1000-q.rest
 }
 paint()
}
// Keep visible estimates in sync with profile preferences, without rebuilding an active queue.
export function refreshPlans(){
 if(state.screen==='today')home()
 else if(state.screen==='routines')routines()
 else if(state.screen==='overview')overview()
 else if(state.screen==='library')browse()
 else if(state.screen==='editor')$('#routineForm').dispatchEvent(new Event('refresh'))
}
export function setSteps(show){
 state.prefs.writtenSteps=show
 save()
 if(state.screen!=='workout')return
 render()
}
export function settings(){
 panel('Einstellungen',`
  <label><input type="checkbox" id="writtenSteps" ${state.prefs.writtenSteps?'checked':''} onchange="setSteps(this.checked)"> Im Training Anleitung statt 3D-Figur zeigen</label>
  <label><input type="checkbox" ${state.prefs.shortcuts!==false?'checked':''} onchange="prefs.shortcuts=this.checked;save();bindKeys()"> Tastenkürzel</label>
  <label><input type="checkbox" ${state.prefs.explain!==false?'checked':''} onchange="prefs.explain=this.checked;save();refreshPlans()"> Übungen vor dem Start erklären</label>
  <label><input type="checkbox" ${state.prefs.countdown!==false?'checked':''} onchange="prefs.countdown=this.checked;save()"> Countdown-Töne</label>
  <label><input type="checkbox" ${state.prefs.cameraMotion!==false?'checked':''} onchange="prefs.cameraMotion=this.checked;save()"> Automatische Kamerafahrten</label>
  <label><input type="checkbox" ${state.prefs.breathe!==false?'checked':''} onchange="prefs.breathe=this.checked;save()"> Atemhilfe</label>
  <label>Wechselpause <select aria-label="Wechselpause" onchange="prefs.rest=+this.value;save();refreshPlans()">
   ${[0,5,8,10,15,20].map(n=>`<option value="${n}" ${state.prefs.rest===n?'selected':''}>${n} s</option>`).join('')}
  </select></label>
  <label><input type="checkbox" ${state.prefs.short?'checked':''} onchange="prefs.short=this.checked;save();refreshPlans()"> Ein Satz je Übung und Seite</label>
  <p class="small">Pausen und Sätze gelten ab dem nächsten Trainingsstart.</p>
  <button class="route" onclick="showKeys()">Tastenkürzel anzeigen</button>
  <button class="route" onclick="adjustments()">Standardwerte für Übungen</button>
  <button class="route" onclick="tvOptions()">TV verbinden</button>`)
}

export function init(){
 state.prefs=loadPrefs()
 state.block=-1
 state.single=null
 state.queue=[]
 state.ids=[]
 state.pos=0
 state.run=false
 state.started=false
 state.lib=false
 state.elapsed=0
 state.demo=true
 state.preview=0
 state.filter=-1
 state.moveQuery=''
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)awake();syncPlayback()})
 dlg.onclose = async () => {
   if (dlg.open) return
   document.body.classList.remove('sessionMenu')
   syncPlayback()
   await Promise.allSettled(dlg.getAnimations().map(animation=>animation.finished))
   if (!dlg.open) dlg.replaceChildren()
 }
 document.addEventListener('click',e=>{if(!e.target.closest('details')&&!e.target.closest('.angles'))$('details')?.removeAttribute('open')})
 profileBadge()
 $('#config').innerHTML=icon('config')
 sound(false)
 bootExperience()
 document.addEventListener('keydown',onKey)
}
