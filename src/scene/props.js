import * as THREE from 'three'
import {V, Y, add, mix, sub} from './rig.js'

// Furniture and equipment of the rigs in ./rig.js. Described movements bring their own list.
const chair=(x,y,z)=>({type:'chair',at:[x,y,z]}),wall=z=>({type:'wall',at:[0,0,z]})
const rigs={
 11:[wall(73.5)],12:[wall(-27),{type:'cushion',at:[10,0,-13]},{type:'chair',at:[42,0,49],back:true}],13:[wall(61.5)],14:[wall(61.5)],
 15:[chair(0,0,-2)],16:[{type:'step',at:[10,0,-13]}],18:[{type:'towel',at:[0,0,57]}],20:[{type:'wall',at:[-46,0,0],side:true}],24:[wall(-10.2)],
 27:[{type:'band'}],28:[chair(0,0,-21),{type:'table',at:[0,0,70]}],29:[chair(0,0,-21)],31:[{type:'stick'}],32:[{type:'table',at:[0,0,75]}]
}

// Closed hands hold the stick or band just below the knuckles.
const grip=l=>{const p=add(l.w,l.point??sub(l.w,l.e).normalize(),8);return l.palm?add(p,l.palm,2.4):p}
const box=(tone,at,...size)=>({tone,at,size}),bar=(tone,a,b,r)=>({tone,a,b,r})
const build={
 wall:({at:[x,,z],side})=>[box('glass',V(x,108,z),side?1:150,216,side?130:1)],
 chair:({at:[x,,z],back})=>[
  box('top',V(x,37,z),44,4,42),
  ...[-1,1].flatMap(d=>[-1,1].map(b=>box('leg',V(x+19*d,17.5,z+b*18),3,35,3))),
  ...back?[box('top',V(x,56,z-19),44,33,3)]:[]
 ],
 table:({at:[x,,z]})=>[
  box('top',V(x,72.5,z),116,3,46),
  ...[-1,1].flatMap(d=>[box('leg',V(x+52*d,36,z+8),4,70,5),box('leg',V(x+52*d,1.5,z+6),5,3,28)])
 ],
 step:({at:[x,,z]})=>[box('top',V(x,7.5,z),57,15,60)],
 cushion:({at:[x,,z]})=>[box('top',V(x,1.3,z),30,2.6,24)],
 // The towel slides along under the feet.
 towel:({at:[x]},limbs)=>[box('top',V(x,.35,limbs[0].a.z),42,.7,28)],
 stick(_,limbs){const [a,b]=limbs.map(grip),r=sub(a,b).normalize();return [bar('wood',add(b,r,-24),add(a,r,24),1.5)]},
 band(_,limbs){
  // The band meets the chest once the hands are level with it.
  const [a,b]=limbs.map(grip),chest=(limbs[0].s.z+limbs[1].s.z)/2,z=(a.z+b.z)/2-chest,over=3*Math.log(1+Math.exp((16-z)/3)),n=12
  const at=t=>add(mix(a,b,t),V(0,0,over*4*t*(1-t)))
  return Array.from({length:n},(_,k)=>bar('band',at(k/n),at((k+1)/n),.65))
 }
}
export const tones={top:0xb9c2c1,leg:0x7d8887,wood:0xb98a5a,band:0xd9682b,glass:0xc6d0cf}
// Boxes {tone, at, size} and bars {tone, a, b, r} for one moment of a movement.
export const shapes=(motion,{limbs})=>(motion.props??rigs[motion.rig]??[]).flatMap(p=>build[p.type](p,limbs))

export function createProps(){
 const group=new THREE.Group(),pool=[],cube=new THREE.BoxGeometry(),rod=new THREE.CylinderGeometry(1,1,1,24)
 const paint=Object.fromEntries(Object.entries(tones).map(([name,color])=>[name,new THREE.MeshStandardMaterial({color,roughness:.85,...name==='glass'?{transparent:true,opacity:.2,depthWrite:false}:{}})]))
 return {group,update(motion,P){
  const list=shapes(motion,P)
  list.forEach(({tone,at,size,a,b,r},n)=>{
   let m=pool[n]
   if(!m){m=new THREE.Mesh();pool.push(m);group.add(m)}
   m.visible=true;m.material=paint[tone];m.castShadow=m.receiveShadow=tone!=='glass';m.quaternion.identity()
   if(size){m.geometry=cube;m.position.copy(at);m.scale.set(...size)}
   else{const d=sub(b,a);m.geometry=rod;m.position.copy(mix(a,b,.5));m.scale.set(r,d.length(),r);m.quaternion.setFromUnitVectors(Y,d.normalize())}
  })
  for(let n=list.length;n<pool.length;n++)pool[n].visible=false
 }}
}
