export function coaching(q,t){
 const phase=q.phases[q.phase]
 const cue=phase?.cue ?? q.cue ?? phase?.name ?? q.name
 const line=typeof cue==='string'?cue:cue.findLast(event=>event.at<=t%1).text
 // Spoken cues name the side themselves, and the status line shows it.
 return (q.side&&!q.voice?q.side+' · ':'')+line
}
