import * as THREE from 'three'
import {moves} from '../data.js'
import {PI, V, X, Y, Z, add, cos, mix, pose, sin, sub} from './rig.js'

// Table centre in front of the athlete, by rig.
const desk={28:64,32:75}

// Reusable articulated meshes. Each local Y axis follows a bone.
export function studio(){
let renderer,scene,actor,cam,sphere,box,rod,thigh,shin,top,arm,sleeve,fore,shade,wall,plane
const cache={},parts=[],bounds=new Map(),basis=new THREE.Matrix4()
const eye=new THREE.Vector3(),right=new THREE.Vector3(),vertical=new THREE.Vector3(),target=new THREE.Vector3()
const skin=0xf1a478,hair=0x202630,pants=0x24394a,shirt=0x398985,accent=0xffb468
function profile(list){
 return new THREE.LatheGeometry(list.map(([y,x])=>new THREE.Vector2(x,y)),28)
}
function ensure(){
 if(renderer)return
 renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 scene=new THREE.Scene();actor=new THREE.Group();cam=new THREE.OrthographicCamera(-1,1,1,-1,1,2000)
 scene.add(actor,new THREE.HemisphereLight(0xfffaff,0xc0d7df,1.8))
 for(let [x,y,z,p] of [[4,8,5,2.1],[-4,3,-5,1.4]]){
  let lamp=new THREE.DirectionalLight(0xfff8ed,p);lamp.position.set(x,y,z);scene.add(lamp)
 }
 sphere=new THREE.SphereGeometry(1,28,20);box=new THREE.BoxGeometry()
 thigh=profile([[-.13,0],[-.09,7],[0,9],[.27,9.5],[.68,7.5],[.95,5.8],[1.04,5],[1.12,0]])
 shin=profile([[-.1,0],[0,5.4],[.22,6.3],[.35,6.4],[.62,4.6],[.95,3.3],[1,3.4],[1.07,0]])
 top=profile([[-.13,0],[-.07,17],[0,18],[.26,15.3],[.45,15],[.7,19],[.87,21],[.99,21],[1.07,17],[1.12,8],[1.12,0]])
 arm=profile([[-.16,0],[0,5.3],[.28,5.5],[.7,4.3],[1,3.9],[1.12,0]])
 sleeve=profile([[-.32,0],[-.28,4],[-.15,6.6],[0,7],[.6,6.8],[1,6.4],[1,0]])
 rod=new THREE.CylinderGeometry(1.7,1.7,1,16).translate(0,.5,0)
 fore=profile([[-.14,0],[0,3.9],[.23,4.6],[.87,2.8],[1,2.7],[1.09,0]])
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 let ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#23383a52');grad.addColorStop(.55,'#23383a18');grad.addColorStop(1,'#23383a00');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 shade=new THREE.MeshBasicMaterial({transparent:true,map:new THREE.CanvasTexture(canvas),depthWrite:false})
 wall=new THREE.MeshBasicMaterial({color:0x91babb,transparent:true,opacity:.21,depthWrite:false})
 plane=new THREE.PlaneGeometry()
}
let index
function mesh(geo,c,p,x,y,z){
 let m=parts[index++]
 if(!m){m=new THREE.Mesh();parts.push(m);actor.add(m)}
 m.visible=true;m.geometry=geo;m.material=typeof c==='object'?c:cache[c]??=new THREE.MeshStandardMaterial({color:c,roughness:.82})
 m.position.copy(p);m.scale.set(x,y,z);m.quaternion.identity();return m
}
function ball(p,c,x,y=x,z=x){return mesh(sphere,c,p,x,y,z)}
function align(m,x,y,z){m.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z));return m}
function bone(g,c,a,b,r=1){let axis=sub(b,a),m=mesh(g,c,a,r,axis.length(),r);m.quaternion.setFromUnitVectors(Y,axis.normalize());return m}
function tube(a,b,c,r){return bone(box,c,mix(a,b,.5),add(mix(a,b,.5),sub(b,a)),r)}
function shadow(p,r){mesh(plane,shade,V(p.x,.2,p.z),r,r,1).rotation.x=-PI/2}
function draw(i,P,mirror){
 index=0;actor.scale.x=mirror?-1:1
 const {root,chest,up,left,hips,front,face,gaze,head,arch,limbs}=P
 shadow(root,128)
 if([11,12,13,14,24].includes(i)){
 let z=i===11?73:i===12?-27:i===24?-13:62
 mesh(box,wall,V(0,88,z),130,176,1)
 mesh(box,0x9cbfc0,V(0,1,z),130,2,2)
 }
 if(i===16)mesh(box,0x80acaa,V(10,7.5,-10),57,15,55)
 if([12,15,28,29].includes(i)){
 let x=i===12?42:0,z=i===12?36:i===15?0:-20
 mesh(box,0x80acaa,V(x,38,z),44,5,40)
 for(let d of [-1,1])for(let b of [-1,1])mesh(box,0x547274,V(x+18*d,18,z+b*16),3,36,3)
 if(i===12)mesh(box,0x80acaa,V(x,55,z-18),44,32,4)
 }
 if(i===18)mesh(box,0x4f8c8b,V(0,.5,limbs[0].a.z),42,1,25)
 if(i===27)tube(limbs[0].w,limbs[1].w,0xec7b36,2)
 if(i===28||i===32){
 const z=desk[i]
 mesh(box,0x80acaa,V(0,72.5,z),116,3,40)
 for(let d of [-1,1]){
 mesh(box,0x547274,V(52*d,36,z+8),4,70,5)
 mesh(box,0x547274,V(52*d,1.5,z+6),5,3,28)
 }
 }
 if(i===31){
 const [a,b]=limbs.map(l=>add(l.w,sub(l.w,l.e).normalize(),4.3)),reach=sub(a,b).normalize()
 bone(rod,0xc98a4b,add(b,reach,-26),add(a,reach,26))
 }

 align(ball(root,pants,18,12,11),hips,hips.equals(left)?up:up.clone().projectOnPlane(hips).normalize(),hips.clone().cross(up).normalize())
 if(i===10){
 for(let j=0;j<=16;j++){let a=j/16;align(ball(add(mix(root,chest,a),front,-arch*sin(PI*a)),shirt,16+4*a,8,11),left,up,front)}
 }else {let axis=sub(chest,root).normalize();align(mesh(top,shirt,root,1,chest.distanceTo(root),.61),left,axis,left.clone().cross(axis))}
 bone(arm,skin,chest,head,1.06)
 function feature(x,y,z,c,rx,ry,rz){return align(ball(add(add(add(head,left,x),gaze,y),face,z),c,rx,ry,rz),left,gaze,face)}
 feature(0,0,0,skin,9.2,12,10)
 feature(0,6,-1,hair,9.9,7.5,10.6);feature(0,0,-5,hair,9.3,9,6)
 feature(-2,8,5,hair,8,5.3,6);feature(0,-2,9.6,skin,1.4,1.9,1.6)
 for(let d of [-1,1]){
 feature(9*d,-1,0,skin,1.6,2.6,1.7);feature(3.7*d,0,9.2,hair,.73,1.03,.6)
 feature(3.9*d,2.1,9,hair,1.8,.41,.5)
 }
 for(let {h,s,k,a,e,w,toe,active,hand} of limbs){
 bone(thigh,pants,h,k);ball(k,pants,5.65);bone(shin,pants,k,a)
 if(active)bone(shin,accent,mix(k,a,.77),mix(k,a,.88),.86)
 let side=Math.abs(toe.y)>.98?X:Y.clone().cross(toe).normalize()
 const foot=add(a,toe,6.8);foot.y-=Math.abs(toe.z)*1.1
 align(ball(foot,i===20?skin:0xfafdfc,4.8,5.8,13.5),side,toe.clone().cross(side),toe)
 ball(a,i===20?skin:0xfafdfc,4.4)
 bone(arm,skin,s,e);bone(sleeve,shirt,s,mix(s,e,.5));ball(e,skin,4);bone(fore,skin,e,w)
 if(hand)bone(fore,accent,mix(e,w,.72),mix(e,w,.86),.99)
 let direction=sub(w,e).normalize()
 if(w.y<10)direction=Z
 else if([11,13,14].includes(i))direction=Y
 let palm=ball(add(w,direction,4.3),skin,3.6,7,2.6)
 palm.quaternion.setFromUnitVectors(Y,direction)
 if(a.y<30)shadow(a,46)
 if(k.y<15)shadow(k,41)
 if(w.y<12)shadow(w,28)
 }
 for(let n=index;n<parts.length;n++)parts[n].visible=false
}
function render(id,t,phase,flip,az,el,width,height){
 ensure()
 const i=moves[id].motion.rig
 let c=renderer.domElement
 if(c.width!==width||c.height!==height)renderer.setSize(width,height,false)
 eye.set(sin(az)*cos(el),sin(el),cos(az)*cos(el))
 right.set(cos(az),0,-sin(az))
 vertical.crossVectors(eye,right)
 let key=i+','+phase,pts=bounds.get(key)
 if(!pts){
  const list=[]
  for(let time of [0,.125,.25,.375,.5,.75,6]){
   let p=pose(i,time,phase)
   for(let point of [p.head,p.root,p.chest,...p.limbs.flatMap(l=>[l.s,l.k,l.a,l.e,l.w,add(l.a,l.toe,17)])]){
    list.push(point.x,point.y,point.z)
   }
  }
  if(desk[i])for(const x of [-58,58])list.push(x,74,desk[i]+10)
  pts=new Float64Array(list)
  bounds.set(key,pts)
 }
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity
 const fx=flip?-1:1,rx=right.x,ry=right.y,rz=right.z,vx=vertical.x,vy=vertical.y,vz=vertical.z
 for(let k=0;k<pts.length;k+=3){
  const ax=pts[k]*fx,ay=pts[k+1],azp=pts[k+2]
  const px=ax*rx+ay*ry+azp*rz,py=ax*vx+ay*vy+azp*vz
  if(px<minX)minX=px;if(px>maxX)maxX=px
  if(py<minY)minY=py;if(py>maxY)maxY=py
 }
 const midX=(minX+maxX)/2,midY=(minY+maxY)/2,sizeX=maxX-minX,sizeY=maxY-minY,ratio=width/height
 target.set(rx*midX+vx*midY,ry*midX+vy*midY,rz*midX+vz*midY)
 let h=Math.max((sizeY+38)*1.09,(sizeX+42)*1.08/ratio)/2
 cam.position.copy(target).addScaledVector(eye,500);cam.up.copy(vertical);cam.lookAt(target)
 cam.left=-h*ratio;cam.right=h*ratio;cam.top=h;cam.bottom=-h;cam.updateProjectionMatrix()
 draw(i,pose(i,t,phase),flip);renderer.render(scene,cam)
 return c
}
Object.defineProperty(render,'camera',{get(){ensure();return cam}})
return render
}
