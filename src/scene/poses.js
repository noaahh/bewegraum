import {V, X, Y, Z, add, cos, joint, mix, PI, sin, sub} from './rig.js'

// Turns a movement written as data (see "Movements" in docs/exercises.md) into the same pose the rigs return.
const LEG=43.7,TRUNK=55
const trunk={hips:[0,94,0],lean:0,sideways:0,roll:0,twist:0,nod:0}
// Starting positions. Placed limbs are [x, y, z]; angles are [forward, out, bend].
const starts={
 standing:{arms:[0,7,8],feet:[11,7,0]},
 chair:{hips:[0,51,0],hands:[13,60,27],feet:[11,7,43]},
 floor:{hips:[0,11,0],hands:[16,24,36],feet:[11,7,86.8],toes:[0,1,0]},
 kneeling:{hips:[0,50.5,0],arms:[0,7,8],feet:[10,6,-43],toes:[0,0,-1]},
 'all-fours':{hips:[0,51,0],lean:81,nod:-8,hands:[19,6,55],feet:[10,6,-43],toes:[0,0,-1],knees:[0,-1,1]},
 back:{hips:[0,11,0],lean:-90,hands:[29,6,-1],elbows:[1,.3,0],feet:[10,7,46],knees:[0,1,0]},
 side:{hips:[0,17,0],lean:-82,roll:-90,leftHand:[-28,6,-32],rightHand:[-38,5,-72],leftElbow:[-1,.5,0],rightElbow:[0,0,1],leftFoot:[0,26,88.4],rightFoot:[0,7,85.6],toes:[-1,0,0]}
}

const pairs={hands:'Hand',arms:'Arm',feet:'Foot',legs:'Leg',toes:'Toes',knees:'Knee',elbows:'Elbow'}
// `hands`, `feet` and so on describe the left side; the right side mirrors it.
function sides(pose){
 const out={...pose}
 for(const [both,one] of Object.entries(pairs)){
  if(!pose[both])continue
  const [a,b,c]=pose[both],angles=both==='arms'||both==='legs'
  out['left'+one]??=[a,b,c];out['right'+one]??=angles?[a,b,c]:[-a,b,c]
  delete out[both]
 }
 return out
}
// A limb is either placed or angled; naming one replaces the other.
function next(previous,pose){
 const add=sides(pose),out={...previous,...add}
 for(const side of ['left','right'])for(const [a,b] of [['Hand','Arm'],['Foot','Leg']]){
  if(add[side+a])delete out[side+b]
  if(add[side+b]){delete out[side+a];if(b==='Leg'&&!add[side+'Toes'])delete out[side+'Toes']}
 }
 return out
}
const lerp=(a,b,t)=>a.map((v,n)=>v+(b[n]-v)*t),rad=PI/180,ease=x=>x*x*(3-2*x)

export function describe({start='standing',poses,hold=false,works=[]}){
 let last=next({...trunk},starts[start])
 const keys=poses.map(({at,...pose})=>({at,...(last=next(last,pose))}))
 const busy=(side,limb)=>works.includes(limb+'s')||works.includes(side+limb[0].toUpperCase()+limb.slice(1))
 function moment(time){
  const t=hold?Math.min(time,keys.at(-1).at):time%1
  let n=keys.findLastIndex(k=>k.at<=t);if(n<0)n=0
  const a=keys[n],b=keys[n+1]??(hold?a:keys[0]),end=keys[n+1]?.at??1
  return [a,b,a===b?0:ease((t-a.at)/(end-a.at))]
 }
 function pose(time){
  const [a,b,t]=moment(time),num=k=>(a[k]+(b[k]-a[k])*t)*rad,root=V(...lerp(a.hips,b.hips,t))
  const turned=(v,axis,angle)=>v.applyAxisAngle(axis,angle)
  // Lean and sideways tilt the trunk, roll turns the whole body around it, twist only the shoulders.
  const up=turned(turned(Y.clone(),Z,-num('sideways')),X,num('lean'))
  const hips=turned(turned(turned(X.clone(),Z,-num('sideways')),X,num('lean')),up,num('roll'))
  const left=turned(hips.clone(),up,num('twist')),front=left.clone().cross(up),chest=add(root,up,TRUNK)
  const gaze=turned(up.clone(),left,num('nod')),face=left.clone().cross(gaze),head=add(add(chest,gaze,20),face,3)
  const supine=up.y<.5&&front.y>.7&&chest.y<25
  if(supine)head.y=11
  const limbs=['left','right'].map((side,n)=>{
   const d=n?-1:1,h=add(root,hips,10*d),s=add(chest,left,19*d);let miss=0,missing
   // Angles start from a limb hanging along the trunk.
   const angled=([f,o,bend],from,across,ahead,lengths,fold)=>{
    const c=cos(f*rad),e=sin(f*rad),dir=add(up.clone().multiplyScalar(-c),ahead,e)
    const over=add(up.clone().multiplyScalar(e),ahead,c)
    const first=add(dir.clone().multiplyScalar(cos(o*rad)),across,d*sin(o*rad)),second=add(first.clone().multiplyScalar(cos(bend*rad)),over,fold*sin(bend*rad))
    const middle=add(from,first,lengths[0])
    return {middle,end:add(middle,second,lengths[1]),toe:add(over.clone().multiplyScalar(cos(bend*rad)),first,-fold*sin(bend*rad))}
   }
   const placed=(at,from,pole,lengths)=>{
    const to=V(...at),span=sub(to,from),reach=lengths[0]+lengths[1]-.3
    if(span.length()>reach){if(span.length()-reach>miss){miss=span.length()-reach;missing=from===h?'foot':'hand'}to.copy(add(from,span.setLength(reach)))}
    return {middle:joint(from,to,pole,...lengths),end:to}
   }
   const limb=(free,fixed,from,across,ahead,lengths,fold,pole)=>{
    const solve=k=>k[side+free]?angled(k[side+free],from,across,ahead,lengths,fold):placed(k[side+fixed],from,pole(k),lengths)
    if(a[side+free]&&b[side+free])return angled(lerp(a[side+free],b[side+free],t),from,across,ahead,lengths,fold)
    if(a[side+fixed]&&b[side+fixed])return placed(lerp(a[side+fixed],b[side+fixed],t),from,mix(pole(a),pole(b),t),lengths)
    const p=solve(a),q=solve(b),end=mix(p.end,q.end,t),bow=sub(mix(p.middle,q.middle,t),mix(from,end,.5))
    return {...placed(end.toArray(),from,bow,lengths),toe:mix(p.toe??Z,q.toe??Z,t)}
   }
   const arm=limb('Arm','Hand',s,left,left.clone().cross(up),[30,27],1,k=>k[side+'Elbow']?V(...k[side+'Elbow']):V(d*.6,-.8,-1))
   const leg=limb('Leg','Foot',h,hips,hips.clone().cross(up),[LEG,LEG],-1,k=>k[side+'Knee']?V(...k[side+'Knee']):V(0,.6,1))
   const aim=k=>k[side+'Toes']?V(...k[side+'Toes']):k[side+'Leg']?leg.toe??Z:Z
   const toe=mix(aim(a),aim(b),t),w=arm.end
   // A hand on the floor lies flat, pointing where the forearm points.
   let point;if(w.y<9){const f=sub(w,arm.middle).setY(0);point=(f.length()>8?f:front.clone().setY(0).add(up.clone().setY(0))).normalize()}
   return {h,s,k:leg.middle,a:leg.end,e:arm.middle,w,toe:toe.lengthSq()>.01?toe.normalize():Z.clone(),active:busy(side,'leg'),hand:busy(side,'arm'),point,miss,missing}
  })
  return {root,chest,up,left,hips,front,face,gaze,head,arch:0,limbs,supine}
 }
 pose.hold=hold
 return pose
}
