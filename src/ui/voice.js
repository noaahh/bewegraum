import {state} from '../state.js'
import {exerciseTips} from '../data.js'

// The trainer explains an exercise before its clock starts, gives the form cues
// right at the start and only encourages towards the end.

// Fitted to the German system voices, which pause at every full stop and comma.
export function speechTime(lines){
 const text=lines.join(' '),count=marks=>text.match(marks)?.length||0
 return text.length/16+.8*count(/[.!?]/g)+.25*count(/[,:]/g)
}

// Voice lines are written for the left side.
const mirror={links:'rechts',rechts:'links',link:'recht',recht:'link'}
function forSide(line,side){
 if(side!=='Rechts')return line
 return line.replace(/\b(link|recht)(s|e[nrms]?)\b/gi,(_,stem,ending)=>{
  const other=mirror[stem.toLowerCase()]
  return (stem[0]===stem[0].toUpperCase()?other[0].toUpperCase()+other.slice(1):other)+ending
 })
}

// Spoken during the pause. `again` marks a second side, set or round, `next` one
// that directly follows the same exercise.
export function introduction(m,again,side,next=false){
 const short=again||state.prefs.explain===false
 const lines=m.voice?(short?[m.voice.again]:m.voice.setup):short?[]:exerciseTips({...m,phase:0})
 const title=next&&side?'Jetzt '+side.toLowerCase():m.name+(side?', '+side.toLowerCase():'')
 return [title+'.',m.caution&&m.caution+'.',...lines.map(line=>m.voice?forSide(line,side):line)].filter(Boolean)
}
// Long enough to hear the whole explanation and get into position.
export function restTime(m,again,first){
 const rest=first?5:state.prefs.rest
 if(again||!state.prefs.voice||state.prefs.explain===false)return rest
 return Math.max(rest,Math.ceil(speechTime(introduction(m,again,m.side?'Links':'')))+2)
}

// Lines with their start in seconds. Form cues come first, encouragement fills
// what is left, so shorter or longer intervals keep the same order. The first
// line may be empty and follows the start signal.
export function script(q){
 const phase=q.phases[q.phase],cue=phase?.cue??q.cue
 const form=q.voice?q.voice.hold.slice(0,q.again?1:undefined):typeof cue==='string'?[cue+'.']:[]
 const lines=form.length?[]:[{at:0,text:''}],gap=1
 let t=0
 for(const text of form){lines.push({at:t,text:forSide(text,q.voice?q.side:'')});t+=speechTime([text])+gap+(t?0:1)}
 if(q.p){
  if(q.n>=6)lines.push({at:Math.floor(q.n/2)*q.p,text:'Halbzeit. Sauber bleiben.'},{at:(q.n-3)*q.p,text:'Noch drei.'})
  return lines.filter((line,i)=>i<(form.length||1)||line.at>=t)
 }
 const push=(q.voice?.push??['Ruhig weiteratmen.','Bleib dran, gleich geschafft.']).map(text=>forSide(text,q.voice?q.side:''))
 const end=q.sec-10,last=push.at(-1)
 const fitting=[]
 let used=0
 for(const text of push.slice(0,-1)){
  if(t+used+speechTime([text])>end)break
  fitting.push(text);used+=speechTime([text])+gap
 }
 const spare=Math.max(0,end-t-used)/(fitting.length||1)
 for(const text of fitting){lines.push({at:t+spare/2,text});t+=speechTime([text])+gap+spare}
 if(end>0&&end>=t-gap)lines.push({at:end,text:'Noch zehn Sekunden.'})
 if(q.sec>7&&q.sec-7>=t-gap)lines.push({at:q.sec-7,text:last})
 return lines
}

let current,lines,next=0,quietBy=0
export function restart(){current=null}
export function lineAt(q,t){
 if(current!==q||lines.sec!==q.sec){current=q;lines=script(q);lines.sec=q.sec;next=0}
 return lines.findLast(line=>line.at<=t)
}
// The next line that is due. Waits for the voice, then skips what is outdated.
export function dueLine(q,t){
 const line=lineAt(q,t),index=lines.indexOf(line)
 if(index<next||speaking())return
 next=index+1
 return line
}

// Browsers can lose the end of an utterance, so waiting has a limit.
function speaking(){return speechSynthesis.speaking&&performance.now()<quietBy}
export function speak(text,flush){
 if(flush)speechSynthesis.cancel()
 const list=[text].flat().filter(Boolean)
 // One utterance per line: some voices stop in the middle of long ones.
 for(const line of list){
  const utterance=new SpeechSynthesisUtterance(line)
  utterance.lang='de-DE'
  speechSynthesis.speak(utterance)
 }
 quietBy=Math.max(flush?0:quietBy,performance.now())+speechTime(list)*2000
}
