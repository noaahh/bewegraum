import * as THREE from 'three'
import {moves} from '../data.js'
import {PI, add, cos, holds, pose, sin} from './rig.js'
import {createPerson} from './person.js'
import {createProps} from './props.js'

// Renders one moment of an exercise and returns the shared canvas.
export function studio(){
let renderer,scene,cam,person,props
const actor=new THREE.Group(),boxes=new Map()
const eye=new THREE.Vector3(),right=new THREE.Vector3(),vertical=new THREE.Vector3(),target=new THREE.Vector3(),local=new THREE.Vector3()
function ensure(){
 if(renderer)return
 renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap
 scene=new THREE.Scene();cam=new THREE.OrthographicCamera(-1,1,1,-1,1,2000);person=createPerson();props=createProps()
 actor.add(person.group,props.group)
 const key=new THREE.DirectionalLight(0xffffff,2.5);key.position.set(45,360,65);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-170,right:170,top:170,bottom:-170,near:10,far:800});key.shadow.mapSize.set(1024,1024);key.shadow.radius=5
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(900,900),new THREE.ShadowMaterial({opacity:.2}));floor.rotation.x=-PI/2;floor.receiveShadow=true
 scene.add(actor,floor,key,new THREE.HemisphereLight(0xffffff,0xb9c4c8,1.5))
}
// Every joint at the given moments, as flat coordinates.
function points({rig,camera},phase,times){
 return times.flatMap(t=>{
  const p=pose(rig,t,phase),legs=p.limbs.flatMap(l=>[l.k,l.a,add(l.a,l.toe,17)])
  return camera.focus==='legs'?legs:[p.head,p.root,p.chest,...legs,...p.limbs.flatMap(l=>[l.s,l.e,l.w])]
 })
}
function extent(list,flip){
 const b=[Infinity,-Infinity,Infinity,-Infinity]
 for(const p of list){
  const x=(flip?-1:1)*p.x*right.x+p.y*right.y+p.z*right.z,y=(flip?-1:1)*p.x*vertical.x+p.y*vertical.y+p.z*vertical.z
  b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x);b[2]=Math.min(b[2],y);b[3]=Math.max(b[3],y)
 }
 return b
}
function render(id,t,phase,flip,az,el,width,height){
 ensure()
 const {motion}=moves[id],hold=holds(motion.rig),canvas=renderer.domElement,ratio=width/height
 if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false)
 eye.set(sin(az)*cos(el),sin(el),cos(az)*cos(el));right.set(cos(az),0,-sin(az));vertical.crossVectors(eye,right)
 const key=motion.rig+','+phase
 if(!boxes.has(key))boxes.set(key,[points(motion,phase,[0,.125,.25,.375,.5,.625,.75,.875]),hold?points(motion,phase,[1,1.5,3,6]):null])
 const [all,settled]=boxes.get(key)
 let b=extent(all,flip)
 // Start wide enough for the way in, then close in on the held position.
 if(settled){const c=extent(settled,flip),e=THREE.MathUtils.smoothstep(t,.4,1.4);b=b.map((v,k)=>v+(c[k]-v)*e)}
 const h=Math.max((b[3]-b[2]+38)*1.09,(b[1]-b[0]+42)*1.08/ratio)/2
 target.copy(right).multiplyScalar((b[0]+b[1])/2).addScaledVector(vertical,(b[2]+b[3])/2)
 cam.position.copy(target).addScaledVector(eye,700);cam.up.copy(vertical);cam.lookAt(target)
 Object.assign(cam,{left:-h*ratio,right:h*ratio,top:h,bottom:-h});cam.updateProjectionMatrix()
 const P=pose(motion.rig,t,phase)
 actor.scale.x=flip?-1:1
 person.update(P,(hold?1:.6)*(.5+.5*cos(2*PI*t)),local.copy(eye).setX(flip?-eye.x:eye.x));props.update(motion,P)
 renderer.render(scene,cam)
 return canvas
}
Object.defineProperty(render,'camera',{get(){ensure();return cam}})
return render
}
