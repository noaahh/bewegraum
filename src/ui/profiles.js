import {state} from '../state.js'
import {loadJournal} from './extras.js'
import {bootExperience} from './experience.js'
import {$, dlg, loadPrefs, panel, pause, sound} from './app.js'

// Keep the original laufraum keys so existing profiles survive the rename.
let profiles=[{id:'default',name:'Mein Profil'}],active=profiles[0]

export function profileKey(key){return active.id==='default'?key:key+'.'+active.id}
export function profileBadge(){
 const button=$('#profile')
 button.title=active.name+' · Profil wechseln'
 button.setAttribute('aria-label',button.title)
 button.textContent=initials(active.name)
}
function initials(name){return name.trim().split(/\s+/).slice(0,2).map(w=>Array.from(w)[0]).join('').toUpperCase().slice(0,3)}
export function chooseProfile(){
 panel('Profile',`<p class="small">Jedes Profil hat eigene Einstellungen und einen eigenen Verlauf in diesem Browser.${state.started&&state.queue[state.pos]?' Beim Wechsel wird das Training pausiert.':''}</p><button class="route" onclick="dlg.close();showHistory()">Trainingsverlauf</button><div id="people"></div><div class="row"><button class="skip" onclick="nameProfile(false)">+ Profil erstellen</button><button onclick="nameProfile(true)">Umbenennen</button></div><p id="profileError" role="alert"></p>`)
 for(const person of profiles){
  const b=document.createElement('button')
  b.className='route person'
  b.setAttribute('aria-pressed',person.id===active.id)
  const avatar=document.createElement('span');avatar.textContent=initials(person.name)
  b.append(avatar,document.createTextNode(person.name))
  if(person.id===active.id)b.append(' ✓')
  b.onclick=()=>person.id===active.id?dlg.close():switchProfile(person)
  $('#people').append(b)
 }
}
export function nameProfile(rename){
 dlg.close()
 panel(rename?'Profil umbenennen':'Profil erstellen','<form id="personForm"><label>Name<input id="personName" type="text" maxlength="32" required autocomplete="off"></label><p id="profileError" role="alert"></p><button class="primary">Speichern</button></form>')
 const field=$('#personName')
 field.value=rename?active.name:''
 field.focus();field.select()
 $('#personForm').onsubmit=e=>{
  e.preventDefault()
  const name=field.value.trim()
  if(!name||profiles.some(p=>(!rename||p.id!==active.id)&&p.name.toLocaleLowerCase()===name.toLocaleLowerCase())){
   $('#profileError').textContent='Bitte einen eindeutigen Namen eingeben.';return
  }
  const person={id:rename?active.id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),name}
  const list=rename?profiles.map(p=>p.id===active.id?person:p):[...profiles,person]
  switchProfile(person,list)
 }
}
function switchProfile(person,list=profiles){
 try{
  localStorage.setItem('laufraum.profiles',JSON.stringify(list))
  localStorage.setItem('laufraum.active',person.id)
 }catch{$('#profileError').textContent='Profil konnte nicht gespeichert werden.';return}
 const changed=person.id!==active.id
 pause();profiles=list;active=person;profileBadge();dlg.close()
 if(!changed)return
 state.prefs=loadPrefs();loadJournal();sound(false)
 state.single=state.routine=null;state.block=state.filter=-1;state.slow=false;bootExperience()
}

export function init(){
 try{
  const list=JSON.parse(localStorage.getItem('laufraum.profiles'))
  if(Array.isArray(list)&&list.some(p=>p.id==='default'))profiles=list
  active=profiles.find(p=>p.id===localStorage.getItem('laufraum.active'))||profiles[0]
 }catch{}
}
