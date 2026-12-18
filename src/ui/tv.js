import {state} from '../state.js'
import {moves, prepared} from '../data.js'
import {pairFor} from './extras.js'
import {availablePlan} from './routines.js'
import {rate} from './session.js'
import {changeDraft, duration, finishEarly, home, overview, planMove, preparedPlan, removeDraft, repeatCue, replaceActive, resumeWorkout, selectPrepared, selectSaved, setAmount, skipExercise, startDraft, supplies} from './experience.js'
import {$, dlg, go, panel, render, sound, toggle} from './app.js'

const pairedPage=location.protocol==='http:'&&/^\/display\/[a-f0-9]{32}\/$/.test(location.pathname)
export function enterTV(){
 dlg.close()
 if(state.lib&&state.started&&state.queue[state.pos])resumeWorkout()
 if(state.lib||!state.queue[state.pos])return
 document.body.className='focus tv';render()
 document.documentElement.requestFullscreen?.().catch(()=>{})
}
export function tvOptions(){
 if(dlg.open)dlg.close()
 panel('Auf dem großen Bildschirm',`${pairedPage?'<img class="pair" alt="QR-Code für die Fernbedienung" src="qr"><p>Mit dem Handy im selben WLAN scannen. Wähle dort eine Session und steuere dein Training.</p>':'<p>Wähle in deiner Session „Auf TV starten“ für die große Ansicht auf diesem Bildschirm.</p><p class="small">Für die Fernbedienung am Computer im Bewegraum-Ordner <code>bun run tv</code> starten. Den TV-Link am großen Bildschirm öffnen und den QR-Code mit dem Handy im selben WLAN scannen.</p>'}${!state.lib&&state.queue[state.pos]?'<button class="primary" onclick="enterTV()">Große Ansicht öffnen</button>':''}`)
}
function remoteCommand(command){
 if(command==='connect'){if(dlg.open&&dlg.querySelector('.pair'))dlg.close();return}
 if(dlg.open){if(dlg.querySelector('#replaceSession')){if(command==='confirmStart'){dlg.querySelector('#replaceSession').click()}else if(command==='resume'){dlg.close();resumeWorkout();enterTV()}}return}
 const [action,a,b]=command.split('-'),n=Number(a)
 if(action==='prepared'&&Number.isInteger(n)&&prepared[n]){selectPrepared(n);return}
 if(action==='saved'&&Number.isInteger(n)&&state.prefs.routines?.[n]){selectSaved(n);return}
 if(action==='home'){home();return}
 if(action==='resume'&&state.started&&state.queue[state.pos]){resumeWorkout();enterTV();return}
 if(state.screen==='overview'){
  if(action==='start'){startDraft(true);return}
  if(Number.isInteger(n)&&state.draft.ids[n]!=null){
   if(action==='remove'){removeDraft(n);return}
   if(action==='swap'&&pairFor(state.draft.ids[n])){changeDraft(n,pairFor(state.draft.ids[n]).find(id=>id!==state.draft.ids[n]));return}
   if(action==='dose'){const value=Number(b),m=planMove(state.draft,n);if(Number.isInteger(value)&&value>=(m.p?1:5)&&value<=(m.p?50:300)){setAmount(state.draft,n,value);overview()}return}
  }
 }
 if(state.lib)return
 if(!state.queue[state.pos]){if(state.session&&/^rate[012]$/.test(command))rate(+command.slice(-1));return}
 switch(command){
  case 'toggle':toggle();break
  case 'prev':go(state.pos-1);break
  case 'next':skipExercise();break
  case 'sound':sound();break
  case 'finish':finishEarly();break
  case 'instruction':repeatCue();break
  case 'replace':replaceActive();break
 }
}
function connectTV(){
 const commands=new EventSource('events')
 commands.onmessage=event=>{remoteCommand(event.data);announce()}
 let previous='',lastUpdate=0
 function announce(){
  const q=state.queue[state.pos]
  const data=JSON.stringify({screen:state.screen,shortcuts:state.prefs.shortcuts!==false,progress:$('#status')?.textContent||'',phase:$('.position.transition span')?.textContent||'',name:state.screen==='overview'?state.draft.name:state.lib?'Wähle deine Session':q?.name||'Training beendet',running:state.run,sound:state.prefs.voice,feedback:state.screen==='complete'&&!!state.session,rating:state.session?.rating,
   time:$('.time')?.textContent||'',cue:$('.cue')?.textContent||'',dialog:dlg.open,confirmStart:dlg.open&&!!dlg.querySelector('#replaceSession'),canResume:state.started&&!!q,canReplace:!!q&&!!pairFor(q.i),
   plans:state.lib&&state.screen!=='overview'?[
    ...(state.prefs.routines||[]).flatMap((p,i)=>availablePlan(p)?[{name:p.name,duration:duration(p),command:'saved-'+i}]:[]),
    ...prepared.map((_,i)=>preparedPlan(i)).filter(p=>p.ids.length).map(p=>({name:p.name,duration:duration(p),command:'prepared-'+p.tint}))
   ]:[],
   plan:state.screen==='overview'?{duration:duration(state.draft),equipment:supplies(state.draft),items:state.draft.ids.map((id,n)=>({name:moves[id].name,n:planMove(state.draft,n).n,reps:!!moves[id].p,side:moves[id].side,alternative:!!pairFor(id)}))}:null})
  if(data!==previous||Date.now()-lastUpdate>5000){previous=data;lastUpdate=Date.now();fetch('status',{method:'POST',body:data}).catch(()=>{previous=''})}
 }
 setInterval(announce,400)
 window.addEventListener('load',()=>tvOptions())
}

export function init(){
 if(pairedPage)connectTV()
}
