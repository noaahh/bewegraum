import {moves} from '../data.js'
import {PI, V, add, cos, holds, mix, pose, sin, sub} from './rig.js'
import {fade, look} from './person.js'
import {shapes, tones} from './props.js'

// The same figure as flat SVG, for browsers without WebGL and for icons.
function view(motion){
 const [az,el]=motion.camera.start.map(a=>a*PI/180)
 return {eye:V(sin(az)*cos(el),sin(el),cos(az)*cos(el)),flat:p=>[p.x*cos(az)-p.z*sin(az),p.y*cos(el)-(p.x*sin(az)+p.z*cos(az))*sin(el)]}
}
const joints=P=>[P.head,P.root,P.chest,...P.limbs.flatMap(l=>[l.k,l.e,l.w,l.a,add(l.a,l.toe,14)])]
function frame(points,size,edge){
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
 const scale=(size-2*edge)/Math.max(w,h)
 return {scale,at:([a,b])=>[+(size/2+(a-x-w/2)*scale).toFixed(1),+(size/2-(b-y-h/2)*scale).toFixed(1)]}
}
const moments=motion=>holds(motion.rig)?[0,.5,1,3]:[0,.25,.5,.75]
const css=(color,far=0)=>'rgb('+[16,8,0].map(k=>Math.round((color>>k&255)*(1-far)+(look.paper>>k&255)*far))+')'

export function figure(id,t,flip=false,phase=0){
 const {motion}=moves[id],P=pose(motion.rig,t,phase),{eye,flat}=view(motion)
 const {scale,at}=frame(moments(motion).flatMap(m=>joints(pose(motion.rig,m,phase)).map(flat)),400,45),on=p=>at(flat(p))
 const parts=[],near=(...points)=>points.reduce((n,p)=>n+p.dot(eye),0)/points.length
 // Every line gets a paper-coloured edge, so crossing limbs stay apart.
 const stroke=(d,width,color)=>`<path d="${d}" stroke="${color}" stroke-width="${(width*scale).toFixed(1)}"/>`,trail=points=>'M'+points.map(on).join('L')
 const lines=(depth,color,...list)=>parts.push([depth,list.map(([d,w])=>stroke(d,w+2.5,css(look.paper))).join('')+list.map(([d,w])=>stroke(d,w,color)).join('')])
 for(const {tone,at:c,size,a,b,r} of shapes(motion,P)){
  if(!size){lines(near(a,b),css(tones[tone]),[trail([a,b]),r*2]);continue}
  const [w,h,d]=size.map(v=>v/2),faces=[[V(w),V(0,h),V(0,0,d)],[V(0,h),V(0,0,d),V(w)],[V(0,0,d),V(w),V(0,h)]]
  parts.push([near(c)-(tone==='glass'?200:0),faces.map(([n,u,v],k)=>{const f=add(c,n,n.dot(eye)<0?-1:1);return `<path d="M${[[1,1],[1,-1],[-1,-1],[-1,1]].map(([p,q])=>on(add(add(f,u,p),v,q))).join('L')}Z" stroke="none" fill="${css(tones[tone],tone==='glass'?.75:[.15,0,.08][k])}"/>`}).join('')])
 }
 const bend=add(mix(P.root,P.chest,.5),P.front,-2*P.arch),low=add(P.chest,sub(P.root,P.chest).normalize(),8)
 lines(near(P.root,P.chest),css(look.ink),['M'+on(P.root)+'Q'+on(bend)+' '+on(low),27],[trail(P.limbs.map(l=>l.s)),11],[trail([P.chest,P.head]),10],[trail([P.head,P.head]),22.4])
 P.limbs.forEach((l,n)=>{
  const d=n?-1:1,leg=css(l.active?look.mark:look.ink,fade(P.hips,d,eye)),arm=css(l.hand?look.mark:look.ink,fade(P.left,d,eye))
  lines(near(l.h,l.k,l.a),leg,[trail([l.h,l.k,l.a,add(l.a,l.toe,14)]),12]);lines(near(l.s,l.e,l.w)+4,arm,[trail([l.s,l.e,l.w,add(l.w,l.point??sub(l.w,l.e).normalize(),8)]),8.5])
 })
 return `<svg viewBox="0 0 400 400" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g${flip?' transform="translate(400 0) scale(-1 1)"':''}>${parts.sort((a,b)=>a[0]-b[0]).map(p=>p[1]).join('')}</g></svg>`
}

// 48-unit line icon of the most telling moment: the end of a hold, the middle of a repetition.
export function pictogram(motion){
 const P=pose(motion.rig,holds(motion.rig)?3:.5),{eye,flat}=view(motion),{at}=frame(joints(P).map(flat),48,7),path=(...points)=>'M'+points.map(p=>at(flat(p)).join(' ')).join('L')
 const [far,near]=P.hips.dot(eye)>0?[1,0]:[0,1],limb=n=>{const l=P.limbs[n];return path(P.chest,l.e,l.w)+path(P.root,l.k,l.a,add(l.a,l.toe,14))}
 return {head:at(flat(P.head)),body:path(P.chest,P.root),front:limb(near),back:limb(far)}
}
