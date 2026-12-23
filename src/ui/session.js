import {state} from '../state.js'
import {moves} from '../data.js'
import {profileKey} from './profiles.js'
import {storeJournal} from './extras.js'
import {$, pause} from './app.js'

export const ratings=['Zu leicht','Genau richtig','Zu schwer']
export function feedback(){
 if(!state.session)return ''
 return `<section class="feedback"><h3>Wie war das Training?</h3><div>${ratings.map((text,i)=>`<button aria-pressed="${state.session.rating===i}" onclick="rate(${i})">${text}</button>`).join('')}</div><small role="status"></small></section>`
}
export function rate(i){
 if(!state.session||!ratings[i])return
 state.session.rating=i;storeJournal()
 document.querySelectorAll('.feedback button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 if($('.feedback small'))$('.feedback small').textContent=state.stored?'Im Verlauf gespeichert':'Nur für diese Sitzung gespeichert'
}
export function forgetSession(){
 try{localStorage.removeItem(profileKey('laufraum.resume'))}catch{}
}
export function checkpoint(){
 if(!state.started||!state.queue[state.pos])return
 const saved={single:state.single,block:state.block,routine:state.routine,ids:state.ids,pos:state.pos,elapsed:state.elapsed,sessionAt:state.session?.at,
  plan:state.queue.map(({i,index,phase,set,side,round,again,label,rest,n,sec,sets})=>({i,index,phase,set,side,round,again,label,rest,n,sec,sets}))}
 try{localStorage.setItem(profileKey('laufraum.resume'),JSON.stringify(saved))}catch{}
}
export function restoreSession(){
 let saved
 try{saved=JSON.parse(localStorage.getItem(profileKey('laufraum.resume')))}catch{}
 if(!saved?.plan?.[saved.pos]||!saved.plan.every(q=>moves[q.i]&&q.sec>0&&q.phase<(moves[q.i].phases.length||1))||!saved.ids?.every(id=>moves[id]))return false
 pause();state.lib=false;state.started=true;state.demo=false;state.angle=null
 ;({single:state.single,block:state.block,routine:state.routine,ids:state.ids,pos:state.pos,elapsed:state.elapsed}=saved)
 state.queue=saved.plan.map(p=>({...moves[p.i],...p,set:p.set??Number(/Satz (\d+)/.exec(p.label)?.[1]||1)}))
 state.session=state.journal.find(entry=>entry.at===saved.sessionAt)||null
 state.preview=Math.max(0,state.elapsed/1000-state.queue[state.pos].rest)
 return true
}

export function enableTone(){
 if(!state.prefs.voice||state.prefs.countdown===false)return
 try{
  state.toneContext??=new AudioContext()
  if(state.toneContext.state==='suspended')state.toneContext.resume().catch(()=>{})
 }catch{}
}

export function countdown(q,before,after){
 if(!state.prefs.voice||state.prefs.countdown===false||state.toneContext?.state!=='running')return
 const end=(before<q.rest*1000?q.rest:q.rest+q.sec)*1000
 const left=Math.ceil((end-after)/1000)
 if(left<1||left>3||left===Math.ceil((end-before)/1000))return
 const t=state.toneContext.currentTime,osc=state.toneContext.createOscillator(),gain=state.toneContext.createGain()
 osc.frequency.value=left===1?880:660
 gain.gain.setValueAtTime(0,t)
 gain.gain.linearRampToValueAtTime(.085,t+.009)
 gain.gain.exponentialRampToValueAtTime(.0001,t+.16)
 osc.connect(gain).connect(state.toneContext.destination);osc.start(t);osc.stop(t+.17)
}

export function init(){
 window.addEventListener('pagehide',checkpoint)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint()})
 document.addEventListener('pointerdown',enableTone)
}
