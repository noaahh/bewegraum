import * as THREE from 'three'
import {Y, add, sin, cos, PI, mix, sub} from './rig.js'

// A deliberately simple figure: round limbs, no face, no anatomy. Orange marks what is working.
export const look={ink:0x24282b,mark:0xf08a24,paper:0xf7f7f7,far:.3}
// How much a limb fades: none on the near side, look.far on the far side.
export const fade=(axis,d,eye)=>look.far*Math.min(1,Math.max(0,.5-d*axis.dot(eye)*1.5))
// Two spheres of different size and the cone that touches both, standing on the origin.
function taper(len,a,b){
 const tilt=Math.asin((a-b)/len),pts=[],n=10
 for(let j=0;j<=n;j++){const w=-PI/2+(PI/2+tilt)*j/n;pts.push(new THREE.Vector2(a*cos(w),a*sin(w)))}
 for(let j=0;j<=n;j++){const w=tilt+(PI/2-tilt)*j/n;pts.push(new THREE.Vector2(b*cos(w),len+b*sin(w)))}
 pts[0].x=pts.at(-1).x=0
 return new THREE.LatheGeometry(pts,28)
}
const parts={thigh:taper(43.7,9.4,6.6),calf:taper(43.7,6.6,4.2),upper:taper(30,5.8,4.6),fore:taper(27,4.6,3.4),
 hand:taper(8.5,3.9,3.3),foot:taper(16.5,4.3,3.3),neck:taper(16,5,4.6),head:new THREE.SphereGeometry(1,36,28)}
// Half width and half depth of the trunk from the seat to the neck.
const trunk=[[-.17,0,0],[-.155,8,5],[-.11,14,8.2],[-.04,17,9.8],[.06,17,10],[.2,15.3,9.4],[.38,14.2,9],[.58,15.8,9.6],[.78,18.4,9.9],[.92,19.6,9],[1,18.2,7.6],[1.06,13,6],[1.1,7,4.6],[1.12,0,0]]
const RINGS=40,SIDES=36

export function createPerson(){
 const group=new THREE.Group()
 // A thin paper-coloured edge separates limbs that cross.
 const rim=new THREE.MeshBasicMaterial({color:look.paper,side:THREE.BackSide})
 rim.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec3 rimN=normalize(normalMatrix*normal);mvPosition.xyz+=vec3(rimN.xy*1.25,-.8);gl_Position=projectionMatrix*mvPosition;')}
 function part(geo){
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial());m.castShadow=true;m.frustumCulled=false
  const r=new THREE.Mesh(geo,rim);r.frustumCulled=false;m.add(r);group.add(m);return m
 }
 const body=new THREE.BufferGeometry(),pos=new Float32Array((RINGS+1)*(SIDES+1)*3),index=[]
 for(let r=0;r<RINGS;r++)for(let s=0;s<SIDES;s++){const a=r*(SIDES+1)+s,b=a+SIDES+1;index.push(a,b,a+1,b,b+1,a+1)}
 body.setAttribute('position',new THREE.BufferAttribute(pos,3));body.setIndex(index)
 const torso=part(body),neck=part(parts.neck),head=part(parts.head)
 const limbs=[0,1].map(()=>Object.fromEntries(['thigh','calf','upper','fore','hand','foot'].map(k=>[k,part(parts[k])])))
 const basis=new THREE.Matrix4(),paper=new THREE.Color(look.paper)
 const along=(m,a,d)=>{m.position.copy(a);m.quaternion.setFromUnitVectors(Y,d.clone().normalize())}
 const tint=(m,color,far)=>m.material.color.set(color).lerp(paper,far)
 return {group,update(P,air,eye){
  const {root,chest,left,hips,front,face,gaze,arch}=P,span=sub(chest,root)
  const head0=P.head.clone();if(P.supine)head0.y=11
  let v=0
  for(let r=0;r<=RINGS;r++){
   // Rings bunch up at both ends, where the outline turns quickly.
   const g=.5-.5*cos(PI*r/RINGS),t=trunk[0][0]+(trunk.at(-1)[0]-trunk[0][0])*g
   let n=0;while(n<trunk.length-2&&t>trunk[n+1][0])n++
   const [t0,w0,d0]=trunk[n],[t1,w1,d1]=trunk[n+1];let q=(t-t0)/(t1-t0);q=n===0?Math.sqrt(q):n===trunk.length-2?1-Math.sqrt(1-q):q
   const w=w0+(w1-w0)*q,d=(d0+(d1-d0)*q)*(1+.03*air*(t>.4?1:0)),u=Math.min(1,Math.max(0,t))
   const at=add(add(root,span,t),front,-arch*sin(PI*u)),tan=add(span,front,-arch*PI*cos(PI*u)).normalize()
   const side=mix(hips,left,u);side.addScaledVector(tan,-side.dot(tan)).normalize();const out=side.clone().cross(tan)
   for(let s=0;s<=SIDES;s++){const a=2*PI*s/SIDES,p=add(add(at,side,w*cos(a)),out,d*sin(a));pos[v++]=p.x;pos[v++]=p.y;pos[v++]=p.z}
  }
  body.attributes.position.needsUpdate=true;body.computeVertexNormals()
  along(neck,add(chest,span.clone().normalize(),1),sub(head0,chest))
  head.position.copy(head0);head.quaternion.setFromRotationMatrix(basis.makeBasis(left,gaze,face));head.scale.set(9.6,12.2,10.8)
  for(const m of [torso,neck,head])tint(m,look.ink,0)
  P.limbs.forEach((l,n)=>{
   const m=limbs[n],d=n?-1:1
   along(m.thigh,l.h,sub(l.k,l.h));along(m.calf,l.k,sub(l.a,l.k));along(m.upper,l.s,sub(l.e,l.s));along(m.fore,l.e,sub(l.w,l.e))
   along(m.hand,l.w,l.point&&l.point.lengthSq()>.1?l.point:sub(l.w,l.e))
   // The sole faces away from the shin; with pointed toes it faces the back of the knee.
   const shin=sub(l.a,l.k).normalize(),sole=add(shin,sub(mix(l.h,l.a,.5),l.k).normalize(),.2);sole.addScaledVector(l.toe,-sole.dot(l.toe)).normalize()
   const heel=add(add(l.a,sole,2.9),l.toe,-2.5),ball=add(add(l.a,sole,3.9),l.toe,14);heel.y=Math.max(heel.y,4.3);ball.y=Math.max(ball.y,3.3)
   along(m.foot,heel,sub(ball,heel))
   // The limb on the far side fades a little, so left and right never blur into one shape.
   for(const k of ['thigh','calf','foot'])tint(m[k],l.active?look.mark:look.ink,fade(hips,d,eye))
   for(const k of ['upper','fore','hand'])tint(m[k],l.hand?look.mark:look.ink,fade(left,d,eye))
  })
 }}
}
