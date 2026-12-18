import {state} from '../state.js'
import {setView, slower, turnCamera} from '../scene/viewer.js'
import {htmlText, routines} from './routines.js'
import {home, pauseOptions, selectSession, skipExercise} from './experience.js'
import {$, dlg, focusMode, go, instructions, main, panel, sequence, toggle} from './app.js'

// Each binding drives both the key handler and the shortcut help.
const keyNames={Enter:'↵',Escape:'Esc',Space:'Leertaste',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓'}
const keyLabel=key=>keyNames[key]||key
const directions=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
let bindings=[]
export function bindKeys(){
 bindings=[]
 for(const item of document.querySelectorAll('[data-keybinding]')){
  item.removeAttribute('aria-keyshortcuts')
  item.removeAttribute('data-keybinding')
 }
 document.body.dataset.shortcuts=state.prefs.shortcuts===false?'off':'on'
 if(state.prefs.shortcuts===false)return
 function bind(key,label,target){
  if(typeof target==='string')target=$(target)
  if(!target||target.disabled)return
  const action=typeof target==='function'?target:()=>target.click()
  const entry={key,label,action}
  bindings.push(entry)
  if(typeof target!=='function'){
   target.dataset.keybinding=''
   target.setAttribute('aria-keyshortcuts',[target.getAttribute('aria-keyshortcuts'),key].filter(Boolean).join(' '))
  }
 }
 function choices(selector){
  Array.from(main.querySelectorAll(selector)).slice(0,9).forEach((b,i)=>{
   const label=b.closest('.sessionCard')?.querySelector('h2,h3')?.textContent||b.querySelector('span:nth-child(2)')?.firstChild?.textContent||b.textContent
   bind(String(i+1),label,b)
  })
 }
 const enter=(label,target)=>bind('Enter',label,target)
 const back=(label,target)=>bind('Escape',label,target)
 switch(state.screen){
  case 'today':
   if($('.entry')){
    state.sessions.forEach(({plan},i)=>bind(String(i+1),plan.name,()=>selectSession(i)))
    enter($('.entry .primary').textContent.trim(),'.entry .primary')
    bind('A',$('.editPlan').textContent.trim(),'.editPlan')
    bind('L','Erste Übung kennenlernen','.exerciseLink')
   }
   break
  case 'routines':
   bind('N','Neue Routine','.pageHeading .primary')
   choices('.loadRoutine,.cardLink,.area')
   back('Heute',home)
   break
  case 'library':
   bind('/','Übung suchen',()=>$('#findMove').focus())
   bind('B','Bereich wählen',()=>$('.libraryToolbar select').focus())
   enter('Erste Übung öffnen','.card')
   back('Heute',home)
   break
  case 'overview':
   enter('Session starten','.overviewHero .primary')
   bind('L','Übungen kennenlernen','.overviewHero .secondary')
   bind('T','Auf TV starten','.tvLink')
   bind('S','Als Routine speichern','.sectionHeading .textAction')
   back('Zurück','.back')
   break
  case 'learn':
   bind('Space',state.demo?'Vorschau anhalten':'Vorschau abspielen','.learnScene .rail>button')
   if(state.learning.motion)bind('Z','Zeitlupe',slower)
   bind('A','Alternative ansehen','.learnAlt')
   bind('+','Zur Routine hinzufügen','.learningText .secondary')
   if($('.nextLearn')){
    enter('Im Ablauf weiter','.nextLearn')
    bind('T','Ausprobieren','.learningText .primary')
   }else enter('Ausprobieren','.learningText .primary')
   back('Zurück','.learnPage>.textAction')
   break
  case 'workout':
   if(!state.queue[state.pos])break
   bind('Space',state.run?'Pause':'Fortsetzen',toggle)
   bind('ArrowLeft','Vorheriges Intervall',()=>go(state.pos-1))
   bind('ArrowRight','Nächstes Intervall',()=>go(state.pos+1))
   bind('N','Übung überspringen',skipExercise)
   bind('F','Fokusansicht',focusMode)
   bind('I','Anleitung',instructions)
   bind('A','Trainingsablauf',sequence)
   bind('Escape',document.body.className?'Fokus verlassen':'Optionen',()=>document.body.className?focusMode():pauseOptions())
   break
  case 'editor':
   bind('/','Übung suchen',()=>$('#exerciseSearch').focus())
   bind('S','Speichern',()=>$('#routineForm .primary').click())
   const saveButton=$('#routineForm .primary')
   saveButton.dataset.keybinding=''
   saveButton.setAttribute('aria-keyshortcuts','S Meta+Enter Control+Enter')
   back('Routinen',routines)
   break
  case 'complete':
   main.querySelectorAll('.feedback button').forEach((b,i)=>bind(String(i+1),b.textContent,b))
   if(state.routine?.returnTo)enter('Zur Session','.actions .primary')
   else{
    bind('S','Routine merken','.actions .primary')
    enter('Heute','.actions .secondary')
   }
   bind('A','Für nächstes Mal anpassen','.editAgain')
   back('Heute',home)
   break
 }
 if(state.engine&&$('.art')&&!$('.scene.reading')){
  ;['Auto','Vorne','Seite','Oben'].forEach((label,i)=>bind(String(i),'Kamera · '+label,()=>setView(i)))
 }
 for(const [key,label,id] of [['H','Heute','#program'],['R','Routinen','#routineNav'],['U','Übungen','#library'],['M','Ton umschalten','#audio'],[',','Einstellungen','#config'],['P','Profile','#profile']]){
  bind(key,label,id)
 }
 bind('V','Verlauf','#historyNav')
}
export function showKeys(){
 const help=[
  ['Tab / ⇧ Tab','Zum nächsten oder vorigen Bedienelement'],
  ['↵','Auswahl bestätigen'],
  ['Esc','Dialog schließen oder zurück']
 ]
 if(state.prefs.shortcuts!==false){
  help.push(['?','Tastenkürzel anzeigen'])
  if(state.screen==='learn'&&state.engine&&state.learning.motion)help.push(['← ↑ ↓ →','Figur drehen und neigen'])
  else if(state.screen==='today')help.push(['← →','Routine wechseln'],['↑ ↓','Übung auswählen'])
  else if(['library','routines','overview'].includes(state.screen))help.push(['← ↑ ↓ →','Auswahl wechseln'])
  if(state.screen==='workout'&&state.engine&&state.queue[state.pos]?.motion&&!state.prefs.writtenSteps)help.push(['⇧ + Pfeile','Figur drehen und neigen'])
  if(state.screen==='editor')help.push(['Alt + ↑ ↓','Übung verschieben'],['⌘ / Ctrl + ↵','Routine speichern'])
 }
 const rows=bindings.map(({key,label})=>[keyLabel(key),key==='Space'&&state.screen==='workout'?'Pause / Fortsetzen':label])
 panel('Tastenkürzel',`<p class="small">Beim Schreiben in einem Feld bleiben die Buchstabenkürzel aus.</p>
  <div class="keyList">${[...rows,...help].map(([key,label])=>`<div><span>${htmlText(label)}</span><kbd>${htmlText(key)}</kbd></div>`).join('')}</div>
  ${state.prefs.shortcuts===false?'<p>Tastenkürzel sind in den Einstellungen ausgeschaltet.</p>':''}`)
}
export function focusChoice(item){
 if(!item)return
 item.focus({preventScroll:true})
 item.scrollIntoView({block:'nearest',inline:'nearest'})
}
function moveChoice(key){
 const inDialog=dlg.open
 if(!inDialog&&state.screen==='today'&&state.sessions.length&&(key==='ArrowLeft'||key==='ArrowRight')){
  selectSession((state.selected+state.sessions.length+(key==='ArrowLeft'?-1:1))%state.sessions.length)
  return true
 }
 const root=inDialog?dlg:main
 const selectors={
  today:'.exerciseLink',
  routines:'.loadRoutine,.cardLink,.area',
  library:'.card',
  overview:'.planExercise',
  editor:'.pickerMove',
  complete:'.feedback button,.actions button,.editAgain'
 }
 const selector=inDialog?'button:not(:disabled),summary,input:not(:disabled),select':selectors[state.screen]
 if(!selector)return false
 const items=Array.from(root.querySelectorAll(selector)).filter(el=>el.getClientRects().length)
 if(!items.length)return false
 const current=items.indexOf(document.activeElement)
 const vertical=key==='ArrowUp'||key==='ArrowDown'
 const grid=items[current]?.closest('.grid,.sessionGrid')
 let step=vertical&&grid?getComputedStyle(grid).gridTemplateColumns.split(' ').length:1
 if(key==='ArrowLeft'||key==='ArrowUp')step=-step
 const next=current+step
 const index=current<0?0:inDialog?(next+items.length)%items.length:Math.min(items.length-1,Math.max(0,next))
 focusChoice(items[index])
 return true
}
export function onKey(e){
 if(e.defaultPrevented||e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return
 const target=e.target
 const edit=target.matches('input,textarea,select,[contenteditable]')
 const key=e.key===' '?'Space':e.key.length===1?e.key.toUpperCase():e.key
 const arrow=directions.includes(key)
 if(edit&&!(dlg.open&&arrow&&target.matches('input[type=checkbox]'))){
  if(!dlg.open&&key==='Escape'&&!target.matches('select')){
   e.preventDefault()
   target.blur()
  }
  return
 }
 if(dlg.open){
  if(state.prefs.shortcuts===false)return
  if(dlg.querySelector('.keyList')){
   if(key==='?'&&!e.repeat){e.preventDefault();dlg.close()}
   return
  }
  if(arrow&&moveChoice(key))e.preventDefault()
  return
 }
 if(state.prefs.shortcuts===false)return
 if(key==='Escape'&&$('.rail details[open]')){
  e.preventDefault()
  $('.rail details').open=false
  $('.rail summary').focus()
  return
 }
 if(key==='?'&&!e.repeat){
  e.preventDefault()
  showKeys()
  return
 }
 if((key==='Space'||key==='Enter')&&target.closest('button,summary,a'))return
 if(arrow){
  if(state.engine&&$('.art')&&!$('.scene.reading')&&(state.screen==='learn'||state.screen==='workout'&&e.shiftKey)){
   e.preventDefault()
   turnCamera(key)
   return
  }
  if(moveChoice(key)){e.preventDefault();return}
 }
 const binding=bindings.find(item=>item.key===key)
 if(!binding)return
 e.preventDefault()
 if(e.repeat)return
 binding.action()
}

export function restoreChoice(item){
 if(state.usingKeys)queueMicrotask(()=>focusChoice(item))
}

export function init(){
 state.usingKeys=false
 document.addEventListener('keydown',e=>{
  if(!e.metaKey&&!e.ctrlKey&&!state.usingKeys){
   state.usingKeys=true
   document.body.dataset.input='keys'
  }
 },true)
 document.addEventListener('pointerdown',()=>{
  state.usingKeys=false
  delete document.body.dataset.input
 },true)
}
