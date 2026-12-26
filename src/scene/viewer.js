import {state} from '../state.js'
import {moves} from '../data.js'
import {poseSymbol} from './pictograms.js'
import {figure} from './figure.js'
import {PI, holds} from './rig.js'
import {studio} from './model.js'
import {htmlText} from '../ui/routines.js'
import {learnExercise, renderLearning, repaint, visualMove} from '../ui/experience.js'
import {$, dlg, icon, main, render} from '../ui/app.js'

let drag,artEl=null,artW=0,artH=0,artObserver,lastDraw=''
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')

export function camera(i,flip){let [x,y]=moves[i].motion.camera.start;return [(flip?-x:x)*PI/180,y*PI/180]}
export function thumbnail(id){return poseSymbol(id)}

export function mediaElement(move){
 if(move.motion)return '<div class="art" title="Zum Drehen ziehen"></div>'
 if(move.image)return `<img class="exercisePhoto" src="${move.image}" alt="${htmlText(move.name)}">`
 return ''
}
export function viewMenu(){
 return `<details><summary aria-label="Ansicht und Tempo" title="Ansicht und Tempo">${icon('camera')}</summary>${viewer()}</details>`
}
export function display(q,t){
 // Lessons show the way into a held stretch again and again.
 if(state.screen==='learn'&&holds(q.motion.rig))t%=3
 let art=$('.art'),flip=q.side==='Rechts'
 if(!state.engine){art.innerHTML=figure(q.i,t,flip,q.phase);return}
 if(art!==artEl||!artW||!artH){artEl=art;artW=art.clientWidth;artH=art.clientHeight}
 // Flat shapes show every jagged edge, so ordinary screens get double resolution too.
 const ratio=2,w=Math.round(artW*ratio),h=Math.round(artH*ratio)
 if(!w||!h)return
 let [az,el]=state.angle||autoView(q,flip)
 let key=q.i+','+t+','+q.phase+','+flip+','+az+','+el+','+w+','+h
 if(key===lastDraw&&art.firstElementChild?.tagName==='CANVAS')return
 let canvas
 try{canvas=state.engine(q.i,t,q.phase,flip,az,el,w,h)}
 catch(error){console.error(error);state.engine=null;art.innerHTML=figure(q.i,t,flip,q.phase);return}
 lastDraw=key
 if(canvas.parentNode!==art)art.replaceChildren(canvas)
}
function viewer(){
 if(!state.engine)return '<div class="angles">2D'+(state.screen==='learn'?'<button aria-pressed="'+state.slow+'" onclick="slower()">½×</button>':'')+'</div>'
 return '<div class="angles">'+['Auto','Vorne','Seite','Oben'].map((s,j)=>'<button onclick="setView('+j+')" aria-pressed="'+(j===0&&!state.angle||state.angle?.[2]===j)+'">'+s+'</button>').join('')+'<button aria-pressed="'+state.slow+'" title="Zeitlupe in der Vorschau" onclick="slower()" '+(state.screen==='workout'&&state.started?'disabled':'')+'>½×</button></div>'
}
export function slower(){state.slow=!state.slow;state.demo=true;if(state.screen==='learn')renderLearning();else render()}
export function setView(j){
 state.angle=[null,[0,0,1],[PI/2,0,2],[0,PI/2,3]][j]
 updateCamera()
}
export function turnCamera(key){
 const q=visualMove(),[az,el]=state.angle||autoView(q,q.side==='Rechts')
 const step=PI/12
 state.angle=[az+(key==='ArrowLeft'?-step:key==='ArrowRight'?step:0),
  Math.max(0,Math.min(PI/2,el+(key==='ArrowUp'?step:key==='ArrowDown'?-step:0)))]
 updateCamera()
}
function updateCamera(){
 repaint()
 document.querySelectorAll('.angles button').forEach((b,j)=>{
  if(j<4)b.setAttribute('aria-pressed',j===0&&!state.angle||state.angle?.[2]===j)
 })
}
export function bindScene(){
 if(!state.engine)return
 let a=$('.art')
 artEl=a;artW=a.clientWidth;artH=a.clientHeight;lastDraw=''
 artObserver?.disconnect()
 if(typeof ResizeObserver!=='undefined'){
  artObserver=new ResizeObserver(entries=>{
   const box=entries[0]?.contentRect
   if(box){artW=box.width;artH=box.height;lastDraw=''}
  })
  artObserver.observe(a)
 }
 a.onpointerdown=e=>{
 let q=visualMove();drag={x:e.clientX,y:e.clientY,base:state.angle||autoView(q,q.side==='Rechts')}
 a.setPointerCapture(e.pointerId)}
 a.onpointermove=e=>{
 if(!drag||!a.hasPointerCapture(e.pointerId))return
 state.angle=[drag.base[0]-(e.clientX-drag.x)*.012,Math.min(PI/2,Math.max(0,drag.base[1]+(e.clientY-drag.y)*.012))]
 updateCamera()}
 a.onlostpointercapture=()=>drag=null
}

let previewFrame,previewTile,holdTimer,held=false,motionLayer,previewW=420,previewH=300
export function stopPreview(){
 clearTimeout(holdTimer);cancelAnimationFrame(previewFrame)
 if(!previewTile)return
 previewTile.classList.remove('previewing')
 motionLayer?.remove()
 previewTile=drawTilePreview=null
}
let drawTilePreview
function measureThumb(){
 const thumb=main.querySelector('.grid .thumb')
 if(!thumb||!thumb.clientWidth)return
 const ratio=Math.min(2,devicePixelRatio)
 previewW=Math.min(420,Math.max(120,Math.round(thumb.clientWidth*ratio)))
 previewH=Math.min(300,Math.max(86,Math.round(thumb.clientHeight*ratio)))
}
function previewMove(tile,speed=1){
 if(previewTile===tile||dlg.open)return
 stopPreview()
 previewTile=tile;tile.classList.add('previewing')
 const i=Number(tile.dataset.move),host=tile.querySelector('.thumb')
 if(!motionLayer){motionLayer=document.createElement('div');motionLayer.className='motion'}
 host.append(motionLayer)
 const start=performance.now()
 let lastFrame=0
 drawTilePreview=now=>{
  lastFrame=now
  const run=speed*(now-start)/1000/(moves[i].p||5),t=holds(moves[i].motion.rig)?run%3:.42+run
  if(state.engine){
   let canvas
   try{canvas=state.engine(i,t,0,false,...camera(i,false),previewW,previewH)}
   catch(error){console.error(error);state.engine=null;motionLayer.innerHTML=figure(i,t);return}
   lastDraw=''
   if(canvas.parentNode!==motionLayer)motionLayer.replaceChildren(canvas)
  }else motionLayer.innerHTML=figure(i,t)
 }
 function frame(now){
  if(!state.lib||!tile.isConnected||dlg.open||document.hidden){stopPreview();return}
  if(now-lastFrame>=33)drawTilePreview(now)
  previewFrame=requestAnimationFrame(frame)
 }
 drawTilePreview(start)
 previewFrame=requestAnimationFrame(frame)
}
export function bindLibrary(){
 measureThumb()
 for(const tile of main.querySelectorAll('.tile')){
  if(!moves[tile.dataset.move].motion)continue
  const card=tile.querySelector('.card')
  tile.onpointerenter=e=>{if(e.pointerType==='mouse'&&!reducedMotion.matches)previewMove(tile,2)}
  tile.onpointerleave=()=>{if(previewTile===tile)stopPreview()}
  card.onfocus=()=>{if(card.matches(':focus-visible')&&!reducedMotion.matches)previewMove(tile)}
  card.onblur=()=>{if(previewTile===tile)stopPreview()}
  card.onpointerdown=e=>{
   held=false
   if(e.pointerType!=='mouse')holdTimer=setTimeout(()=>{held=true;previewMove(tile)},350)
  }
  card.oncontextmenu=e=>e.preventDefault()
  card.onpointercancel=()=>stopPreview()
  card.onpointerup=e=>{if(e.pointerType!=='mouse')stopPreview()}
 }
}
export function openMove(i){
 if(held&&!state.usingKeys){held=false;return}
 held=false
 learnExercise(i)
}

// Keep the prescribed view for the start, then ease to a complementary angle.
export function autoView(q,flip){
 const start=camera(q.i,flip)
 if(state.prefs.cameraMotion===false||reducedMotion.matches)return start
 const seconds=state.screen!=='learn'&&state.started?Math.max(0,state.elapsed/1000-q.rest):state.preview
 const phase=seconds%20
 const x=Math.min(1,Math.max(0,Math.min(phase-6,19-phase)/3))
 const smooth=x*x*(3-2*x),[az,el]=q.motion.camera.detail
 return [start[0]+smooth*(az*(flip?-1:1)*PI/180-start[0]),start[1]+smooth*(el*PI/180-start[1])]
}

export function init(){
 state.angle=null
 state.slow=false
 state.engine='WebGL2RenderingContext' in window||'WebGLRenderingContext' in window?studio():null
 window.addEventListener('resize',()=>{artEl=null;measureThumb();if($('.art'))repaint()})
}
