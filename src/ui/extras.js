import {state} from '../state.js'
import {activeMove, blocks, moveList, moves, pairs} from '../data.js'
import {thumbnail} from '../scene/viewer.js'
import {profileKey} from './profiles.js'
import {htmlText} from './routines.js'
import {ratings} from './session.js'
import {replaceActive} from './experience.js'
import {$, browse, build, dlg, fmt, go, icon, panel, refreshPlans, save, updateText} from './app.js'

// History records only intervals that ran to completion.

export function loadJournal(){
 state.journal=[];state.stored=true
 try{
 const data=JSON.parse(localStorage.getItem(profileKey('laufraumHistory'))||'[]')
 if(Array.isArray(data))state.journal=data
}catch{state.stored=false}
}

export function storeJournal(){
 try{localStorage.setItem(profileKey('laufraumHistory'),JSON.stringify(state.journal));state.stored=true}catch{state.stored=false}
}
export function recordInterval(q){
 if(!state.session){
  state.session={at:Date.now(),routine:state.routine?.name,single:state.single,block:state.block,short:!!state.prefs.short,seconds:0,parts:[],planned:state.queue.length}
  state.journal.unshift(state.session)
 }
 state.session.seconds+=q.sec
 state.session.parts.push([state.pos,q.i,q.sec])
 storeJournal()
}
export function sessionText(s){
 const count=new Set(s.parts.map(x=>x[1])).size
 return fmt(s.seconds)+' min · '+count+(count===1?' Übung':' Übungen')+
 (new Set(s.parts.map(x=>x[0])).size<s.planned?' · Teiltraining':'')
}
export function showHistory(){
 const date=new Intl.DateTimeFormat('de-CH',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
 const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7)
 const week=state.journal.filter(s=>s.at>=start)
 panel('Verlauf',`<p>Diese Woche · ${new Set(week.map(s=>new Date(s.at).toDateString())).size} von 7 Tagen · ${fmt(week.reduce((n,s)=>n+s.seconds,0))} min</p>
 <p class="small">${state.stored?'Nur in diesem Browser gespeichert.':'Speicher nicht verfügbar. Verlauf nur bis zum Neuladen sichtbar.'} Nur vollständig abgelaufene Intervalle zählen. Pausen werden abgezogen.</p>
 ${state.journal.length?'':'<p>Noch keine Intervalle abgeschlossen.</p>'}`)
 for(const entry of state.journal){
  const row=document.createElement('details')
  row.className='log'
  const title=document.createElement('summary')
  const name=entry.single!==null?(moves[entry.single]?.name??'Übung '+entry.single):(blocks[entry.block]||'Mobility & Prehab')+(entry.short?' · Kurz':'')
  title.textContent=entry.routine||name
  const description=document.createElement('span')
  description.className='small';description.textContent=date.format(entry.at)+' · '+sessionText(entry)+(ratings[entry.rating]?' · '+ratings[entry.rating]:'')
  title.append(description);row.append(title)
  const totals=new Map()
  for(const [,i,secs] of entry.parts)totals.set(i,(totals.get(i)||0)+secs)
  for(const [i,sec] of totals){
   const line=document.createElement('div');line.className='small';line.textContent=(moves[i]?.name??'Übung '+i)+' · '+fmt(sec)
   row.append(line)
  }
  dlg.append(row)
 }
}
export function customMove(i){
 const m=moves[i],n=state.prefs.personal?.[i]?.n??m.n
 return {...m,n,sec:m.p?n*m.p:n,sets:state.prefs.short?1:m.sets}
}
export function adjustments(){
 if(dlg.open)dlg.close()
 panel('Meine Übungen',`<p class="small">Passe die Dauer oder die Wiederholungen pro Seite und Satz an. Ausgelassene Übungen bleiben in der Bibliothek verfügbar.</p>
 ${moveList.map(({i,name,p})=>{
 const opt=state.prefs.personal?.[i]||{}
 return `<button class="route edit" onclick="editMove(${i})"><span>${htmlText(name)}${opt.hard?' · Schwer':''}</span>${opt.skip?'Ausgelassen':customMove(i).n+(p?' Wdh.':' s')}</button>`
 }).join('')}`)
}
export function editMove(i,fromList=true,fromLibrary=false){
 const m=moves[i],opt=state.prefs.personal?.[i]||{}
 dlg.close()
 panel(htmlText(m.name),`<form id="personal">
 <label>${m.p?'Wiederholungen':'Sekunden'}${m.side?' je Seite':''} <input id="amount" type="number" required min="${m.p?1:5}" max="${m.p?50:300}" value="${customMove(i).n}"></label>
 <label><input id="hard" type="checkbox" ${opt.hard?'checked':''}> Als schwer markieren</label>
 <label><input id="omit" type="checkbox" ${opt.skip?'checked':''}> Im Programm auslassen</label>
 <p class="small">Änderungen gelten ab dem nächsten Trainingsstart. Dein laufendes Training bleibt erhalten.</p>
 <button class="primary">Speichern</button>
 <button type="button" id="defaults">Standardwerte einsetzen</button></form>`)
 $('#defaults').onclick=()=>{$('#amount').value=m.n;$('#hard').checked=$('#omit').checked=false}
 $('#personal').onsubmit=e=>{
  e.preventDefault()
  state.prefs.personal??={}
  state.prefs.personal[i]={n:+$('#amount').value,hard:$('#hard').checked,skip:$('#omit').checked}
  save();dlg.close()
  if(fromList||fromLibrary)refreshPlans()
  if(fromList)adjustments()
 }
}
export function guide(q,t,prep,remaining,cycle){
 const next=state.queue[state.pos+1],status=$('#guide')
 const early=state.run&&!prep&&remaining<=5&&next
 const phase=prep?(state.pos===0?'Bereit machen':state.queue[state.pos-1].index!==q.index?'Als Nächstes':q.side==='Rechts'?'Seitenwechsel':'Nächster Satz'):''
 $('.position').classList.toggle('transition',prep)
 updateText($('.position span'),phase||(state.single!==null?'Einzeltraining':(q.index+1)+' / '+state.ids.length)+' · '+(state.routine?.name||blocks[q.b]))
 let text='',intensity=0
 if(early)text='Danach · '+next.name+(next.label?' · '+next.label:'')
 else if(state.run&&!prep&&state.prefs.breathe!==false&&q.breathing){
  const synced=q.breathing==='synced'
  const p=synced?(cycle+.5)%1:(t%8)/8
  intensity=(1-Math.cos(p*2*Math.PI))/2
  text=p<.5?'Einatmen':'Ausatmen'
  status.querySelector('i').style.transform='scale('+(.4+.6*intensity)+')'
 }
 const mode=early?'upcoming':text?'breathing':''
 if(status.className!==mode)status.className=mode
 updateText(status.querySelector('span'),text)
}

export function pairFor(i){return pairs.find(pair=>pair.includes(i))}
export function alternativeButton(i){
 return pairFor(i)?`<button class="variant" onclick="variants(${i})">Alternative ${icon('right')}</button>`:''
}
export function variants(i){
 const [base,alt]=pairFor(i),selected=state.routine&&!state.lib?i:activeMove(base)
 if(dlg.open)dlg.close()
 panel('Übung wählen',`<p class="small">Deine Auswahl gilt für diese Übung in deinem Programm.</p><div class="choices">${[base,alt].map(id=>`<button class="choice" aria-pressed="${id===selected}" onclick="pickVariant(${base},${id})"><div class="thumb">${thumbnail(id)}</div>${htmlText(moves[id].name)}<span class="small">${state.prefs.personal?.[id]?.skip?'Wieder aufnehmen':id===selected?'Im Programm':'Auswählen'}</span></button>`).join('')}</div>`)
}
export function pickVariant(base,id){
 const inLibrary=state.lib,current=state.queue[state.pos]
 if(!inLibrary&&state.started&&current){
  dlg.close()
  if(id!==current.i)replaceActive()
  return
 }
 if(state.prefs.personal?.[id]?.skip)state.prefs.personal[id].skip=false
 state.prefs[base]=id===base?null:id;save();dlg.close()
 if(inLibrary){browse();return}
 if(state.single!==null)state.single=id
 build();go(Math.max(0,state.queue.findIndex(q=>q.i===id)))
}

export function init(){
 state.journal=[]
 state.session=null
 state.stored=true
 loadJournal()
}
