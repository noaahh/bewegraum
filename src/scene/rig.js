import * as THREE from 'three'

// Centimetres. +X is the athlete's left, +Y up, +Z forward.
// End effectors are planted in world space. Bend poles select the joint plane.
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Y=V(0,1),X=V(1),Z=V(0,0,1)
export const add=(p,d,n=1)=>p.clone().addScaledVector(d,n),sub=(p,q)=>p.clone().sub(q),mix=(p,q,t)=>p.clone().lerp(q,t)
export const {sin,cos,PI,sqrt}=Math
export function joint(a,b,pole,l,r){
 const axis=sub(b,a),d=axis.length();axis.normalize()
 const x=(d*d+l*l-r*r)/(2*d)
 return add(add(a,axis,x),add(pole,axis,-pole.dot(axis)).normalize(),sqrt(Math.max(0,l*l-x*x)))
}
const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
// Ankle offset when the heel lifts by angle b and the ball of the foot stays put.
export const heel=b=>V(0,6.4*cos(b)+12.6*sin(b)-6.4,12.6*(1-cos(b))+6.4*sin(b))
// Movements described as data, by rig number. See ./poses.js.
export const described={}
// Held movements go in once and stay there; all others repeat every cycle.
const held=new Set([0,2,3,5,6,7,9,11,12,20,22,28,29,30,31,32])
export const holds=i=>described[i]?.hold??held.has(i)
export function pose(i,time,phase=0){
 if(described[i])return described[i](time)
 const t=time%1,u=.5-.5*cos(2*PI*t),v=u*2-1
 let sway=0,root=V(0,94.35,0),up=Y,left=X,hips=X,tilt=0,headTilt=0,arch=0
 const raise=.62*u,drop=t<.75?ease(t/.75):ease((1-t)*4)
 // Held stretches move in once, then sink a little further with every breath.
 const enter=ease(time/.8),deep=1-Math.exp(-time/3),lift=ease((time-.2)/.7)
 const bridge=i===17?.8*ease(t*4)*ease((1-t)*4):i===18?.48:.55
 // Arms follow the legs a moment later.
 const late=.5-.5*cos(2*PI*(t-.03))
 switch(i){
 case 0:{const e=ease(time/.9);sway=v*ease((time-.8)/.6);root=V(5*sway,92.5-57.5*e,-20*e);tilt=.47*e+.3*e*(1-e);headTilt=-.32*e;break}
 case 1:case 4:case 5:root=V(0,11,0);tilt=i===5?.12+enter*(.36+.16*deep+.03*u):-.46;headTilt=i===5?-.12*enter:.1;break
 case 2:case 3:{
 // The hips sink towards the heels on an arc around the knees.
 const low=i===2?.37:.6,a=low+.5*(1-enter)+.05*(1-deep)+.012*u
 root=V(0,7+43.7*sin(a),(i===2?11:6)-43.7*cos(a));tilt=.12*(1-enter);break}
 case 6:{
 // From all fours: the knee comes forward first, then the pelvis sinks.
 const e=ease((time-.35)/.75);root=V(0,50-32*e-1.5*deep+.6*u*e,0);tilt=1.4-.62*e+.18*deep*e+.02*u*e;headTilt=-.2;break}
 case 7:case 12:{
 const reach=i===7?1+enter*(7+5*deep+1.2*u):16+enter*(3+2*deep+.6*u)
 root=V(0,7+sqrt(43.7*43.7-reach*reach),reach-(i===7?0:16));tilt=i===7?.1*(1-enter)-.05*deep:.42*(1-enter)-.04*deep;break}
 case 8:root=V(29,44,-19);tilt=1.36;break
 case 9:case 17:case 18:case 21:case 25:{
 root=V(0,11+([9,21].includes(i)?0:29*bridge),0)
 let rise=(root.y-11)/55;up=V(0,-rise,-sqrt(1-rise*rise));root.z=-55-55*up.z;headTilt=Math.asin(rise)-.12*rise;root.y+=6.5*rise
 if(i===9){const a=1.115*ease(time);hips=V(cos(a),-sin(a),0);root.y=11+5*ease(time)}
 break
 }case 10:case 23:root=V(i===23?-2.5*u:0,51,0);up=Z;arch=i===10?8*v:0;headTilt=i===10?.78*v-.18:-.12;break
 case 11:{
 // Both feet stay down: the rear leg sets how low the pelvis travels as it moves forward.
 const z=4+enter*(4+1.5*deep+.5*u),y=7+sqrt(87.2*87.2-(z+31)**2)
 root=V(0,y-6*phase*enter,z);tilt=.18+.05*enter;break}
 case 13:case 14:{const l=heel(raise);root=V(i===14?10:0,94.35+l.y,l.z);tilt=.08;break}
 case 15:root=V(0,51,0);break
 case 16:root=V(10,108-21*drop,-8*drop);tilt=.26*drop;break
 case 22:{
 // The hips lift off the floor while shoulder and knee keep their place.
 const p=.78-.41*enter-.012*u*enter,n=sqrt(1+p*p)
 up=V(0,p/n,-1/n);left=V(0,-1/n,-p/n);hips=left
 root=V(0,5+30+19/n-55*p/n,-51.6+55/n+19*p/n-6.6);break}
 case 19:case 26:
 root=V(0,16.8,0);up=V(0,0,-1);left=V(0,1,0);hips=left;break
 case 20:const e=ease(time/.55);root=V(1+e*9+e*(.5*sin(5.1*time)+.3*sin(8.3*time+1)),93.4,-1-e+.3*e*sin(6.4*time));break
 case 24:root=V(0,92,0);break
 case 28:root=V(0,51,-14);tilt=.08+enter*(.44+.16*deep+.04*u);headTilt=-.6*tilt;break
 case 29:root=V(0,51,-14);tilt=.04+enter*(.36+.16*deep+.04*u);headTilt=-.5*tilt;break
 case 30:{
 // The pelvis travels on an arc around the planted knee.
 const z=7+enter*(13+5*deep+1.2*u)
 root=V(0,7+sqrt(43.7*43.7-z*z),z);tilt=.03-lift*(.09+.03*deep+.015*u);headTilt=-.12*lift;break}
 case 31:root=V(0,94,0);tilt=-.02-.05*enter;headTilt=-.05;break
 case 32:{
 // The elbows stay on the table, so the shoulders set the hip position.
 tilt=1.36+enter*(.2+.06*deep+.012*u);headTilt=.1*enter
 const y=91.5-enter,shoulder=y+55*cos(tilt)
 root=V(0,y,57-sqrt(884-(78.5-shoulder)**2)-55*sin(tilt));break}
 }
 if(tilt)up=V(0,cos(tilt),sin(tilt))
 if(i===0){
  // The trunk leans against the weight shift.
  up=V(-.045*sway,up.y,up.z).normalize();left=up.clone().cross(Z).normalize()
 }
 if(i===8)left=X.clone().applyAxisAngle(up,.1+1.36*u)
 const front=left.clone().cross(up),chest=add(root,up,55)
 if(i===10||i===23)chest.y=60
 if(i===19||i===26)chest.y=25
 const gaze=up.clone().applyAxisAngle(left,headTilt),face=left.clone().cross(gaze)
 const head=add(add(chest,gaze,20),face,3)
 if([9,17,18,21,25].includes(i))head.set(0,11,chest.z-21)
 const limbs=[1,-1].map(d=>{
 const L=d===1,h=add(root,hips,10*d),s=add(chest,left,19*d)
 let a=V(d*11,7,0),k,e,w=add(s,Y,-56),toe=Z,pole=Z,elbow=V(d*.6,-.8,-1),active=false,hand=false,point,palm
 switch(i){
 case 0:{
 const e=ease(time/.9),b=e*PI/2
 a.x=22*d;pole=V(.56*d,0,1);toe=V(.32*d,0,1);w=add(s,V(d*4*(1-e),-55*cos(b),55*sin(b)));palm=V(-d*(1-e),-e,0);active=true;break}
 case 1:{
 // Knees follow a circular locus around the fixed hip-to-ankle axis.
 a=V(42*d,7,52.5);pole=Y.clone().applyAxisAngle(sub(a,h).normalize(),-sin(2*PI*t)*1.4)
 w=V(26*d,5.4,-37);point=V(.5*d,0,-1);palm=V(0,-1,0);active=true;break}
 case 2:case 3:
 k=V(10*d,7,i===2?11:6);a=V(10*d,i===2?6:15,i===2?-33:-36);toe=i===2?V(0,0,-1):V(0,-1,.18);{
 const thigh=sub(k,add(root,hips,10*d)).normalize(),over=V(0,thigh.z,-thigh.y)
 w=add(add(add(root,hips,11*d),thigh,20),over,10.5);point=thigh;palm=over.negate();active=true;break}
 case 4:case 5:
 a=V(12*d,i===4?25:7,85);k=mix(h,a,.5);k.y+=i===4?4:1
 toe=i===5?Y:V(phase===2?0:.55*sin(2*PI*t)*(phase?-1:1),.646+.763*(phase===2?.75:.55)*cos(2*PI*t),.763-.646*(phase===2?.75:.55)*cos(2*PI*t))
 if(i===4){w=V(d*26,5.4,-37);point=V(.5*d,0,-1);palm=V(0,-1,0)}
 else{const z=60-4*Math.log(1+Math.exp((60-s.z-sqrt(Math.max(9,55*55-(s.y-21)**2)))/4));w=V(d*12.5,25-6*z/60,z);point=V(0,-.1,1);palm=V(0,-1,-.1)}
 active=i===4;break
 case 6:
 if(L){
  const e=ease(time/.65);a=V(10-17*e,6+e+6*sin(PI*e),-43+57*e);toe=V(0,0,-1).lerp(V(-1,0,.25),e)
  k=joint(h,a,V(.5*e,-1+.75*e,.4+.6*e),43.7,43.7);k.y=Math.max(k.y,6.5)
 }else{k=V(-10,7,h.z-sqrt(43.7*43.7-(h.y-7)**2));a=V(-10,6,k.z-43);toe=V(0,0,-1)}
 w=V(L?38:-33,6.9,48);active=L;break
 case 7:case 12:
 if(L){k=V(10,7,i===7?0:-16);a=i===7?V(10,6,-43):V(10,50.3,-21);toe=i===7?V(0,0,-1):V(0,1,-.04)}
 else{a=V(-10,7,i===7?54:47);k=joint(h,a,V(0,.6,1),43.7,43.7)}
 if(i===12&&L){w=V(38,77.5,20);point=V(-.1,-.12,1);palm=V(0,-1,0)}
 else{
  // Hands rest on the front thigh.
  const at=i===12?k:joint(V(-10,root.y,root.z),V(-10,7,54),V(0,.6,1),43.7,43.7)
  const thigh=sub(at,V(-10,root.y,root.z)).normalize(),over=V(0,thigh.z,-thigh.y)
  if(i===7&&L){w=V(19.5,root.y+8,root.z-1);point=V(-.45,-.25,.9);palm=V(-1,0,0);elbow=V(1,0,-.35)}
  else{w=add(add(V(-10,at.y,at.z),thigh,-15),over,10.5);point=thigh.clone().add(V(.2,0,0));palm=over.negate()}
 }
 active=L;break
 case 8:
 a=L?V(55,7,0):V(h.x-sqrt(87.2*87.2-(h.y-7)**2-h.z*h.z),7,0);pole=V(d*.4,0,1)
 w=L?add(s,left,56):V(27,4.6,35);if(!L){point=V(.1,0,1);palm=V(0,-1,0)}active=L;hand=L;break
 case 9:
 {
 // Knees start over the hips, then sink to the side together.
 const e=ease(time),b=1.36*e+.14*deep+.02*u
 k=add(h,V(40*sin(b),40*cos(b),16));a=add(k,V(0,-.25,1).lerp(V(-.3,0,.95),e).normalize(),43)
 toe=V(0,.35,1).lerp(X,e);w=V(s.x+54.5*d,5,s.z);palm=Y;active=true;break}
 case 10:case 23:{
 const b=i===23?late*PI/2:0
 k=V(10*d,7,0);a=add(k,V(0,0,-43));toe=V(0,0,-1)
 if(L&&i===23){
  // Hip and knee extend together until the foot is level with the hip.
  const reach=61.5+24.5*u,down=.797*(1-u)+.03*u;a=add(h,V(0,-sin(down),-cos(down)),reach);k=joint(h,a,V(0,-1,.6),43.7,43.7)}
 w=L?V(19,5.5,55):add(s,V(0,-54.5*cos(b),54.5*sin(b)))
 elbow=V(d*.15,0,-1);palm=V(0,-1,0);point=V(-.12*d,-.25*sin(2*(L?0:b)),1);active=L&&i===23;hand=!L&&i===23;break}
 case 11:
 a.z=L?-31:29;pole=Z;w=V(19*d,137,69);point=Y;palm=Z;active=L;break
 case 13:case 14:case 15:{
 const b=i===15?.42*u:raise
 a=add(V(d*11,7,i===15?43:0),heel(b))
 toe=V(0,-sin(b),cos(b));active=true
 if(i===14&&!L){a=V(-10,34,-30);toe=V(0,-.6,1);active=false}
 if(i===15){k=joint(h,a,V(0,.6,1),43.7,43.7);w=V(12*d,k.y+11,k.z-13);point=V(0,-.12,1);palm=V(0,-1,0)}
 else{w=V(d*19,142,57.5);point=Y;palm=Z}
 break}
 case 16:a=L?V(10,22,0):V(-10,24-15.6*drop,17+8*ease(drop*1.6));toe=L?Z:V(0,.45,1);active=L;w=V(root.x+d*19.5,root.y+7,-1);point=V(-d*.45,-.25,.9);palm=V(-d,0,0);elbow=V(d,0,-.35);break
 case 17:case 18:case 25:{
 let progress=u,step=0
 if(i===25){const at=6*u-(L?0:1);progress=0;for(let j=0;j<3;j++){const x=Math.max(0,Math.min(1,at-2*j));progress+=(1-cos(PI*x))/6;step+=3*sin(PI*x)**2}}
 a=V(10*d,i===17?7:i===18?7.4:6.9+step,i===17?51:46+(i===18?22:26)*progress)
 if(i===17&&!L){let dir=V(0,.17+.39*bridge,1).normalize();k=add(h,dir,43);a=add(k,dir,43)}
 pole=Y;toe=i===17&&L?Z:Y;w=add(s,V(9*d,5.6-s.y,54));elbow=V(d,.1,-.2);palm=V(0,-1,0);point=V(.1*d,0,1);active=L||i!==17;break}
 case 19:case 22:case 26:{
 const upper=i===22?!L:L
 if(i===19){let b=L?.57*u:0;k=add(h,V(0,43*sin(b),43*cos(b)));a=add(k,sub(k,h))}
 if(i===22){
  // The upper leg rests on the lower one.
  const low=add(root,hips,10),dy=low.y-7.5,knee=add(low,V(0,-dy,sqrt(43*43-dy*dy)));a=add(knee,V(-42,L?0:9,9))
  k=L?knee:joint(h,a,V(1,0,.3),43.7,43.7)}
 if(i===26){a=V(0,L?17:8,63);pole=V(-1,L?1.9*u:0,0)}
 toe=i===22?Z:V(-1,0,0)
 if(upper){
  const out=left.clone().multiplyScalar(d);w=add(add(root,out,20.5),V(i===22?3:-3,0,-7))
  point=up.clone().negate().addScaledVector(X,i===22?-.3:.3);palm=out.negate();elbow=V(-.6,1,0)
 }
 else if(i===22){e=V(0,5,s.z);w=add(e,X,27);w.y=6.1;point=X;palm=V(0,-1,0)}
 else {e=V(s.x-18,5,s.z-23.5);w=add(e,sub(add(head,V(0,-11,2)),e).setLength(27));point=sub(add(head,V(3,-9,0)),w);palm=Y}
 active=upper;break}
 case 20:
 if(L)a.x=10;else{const e=ease((time-.4)/.6);a=V(-9-3*e,7+26*e,-21*e);toe=V(0,-.5*e,1)}
 w=V(root.x+d*19.5,100,-1);point=V(-d*.45,-.25,.9);palm=V(-d,0,0);elbow=V(d,0,-.35);active=L;break
 case 21:{
 let b=L?1.5*u:0;k=add(h,V(0,43*cos(b),43*sin(b)));a=add(k,Z,43);toe=Y
 b=L?0:1.54*late;w=add(s,V(0,56*cos(b),-56*sin(b)));palm=V(-d,0,0);active=L;hand=!L;break}
 case 24:case 27:{
 let b=i===24?-.24+1.12*u:1.49*u
 if(i===24){a.z=17;e=add(s,V(d*30*cos(b),30*sin(b),-5));w=add(e,V(d*4,26,0))}
 else w=add(s,V(d*56*sin(b),0,56*cos(b)))
 if(i===24){palm=Z}else{palm=V(-d*cos(b),0,sin(b))}
 hand=true;break}
 }
 switch(i){
 case 28:a=V(54*d,8.4,46.5);pole=Y;toe=V(.35*d,.85,.45);w=V(16*d,79,s.z+sqrt(54*54-(s.y-79)**2));point=Z;palm=V(0,-1,0);hand=true;break
 case 29:
 a=L?V(-15,63,21):V(-12,7,29)
 k=joint(h,a,L?V(1,.42-.14*enter,.45):Z,43.7,43.7)
 toe=L?V(-.1,.3,1):Z
 w=L?add(k,V(-3,10,-6)):V(-19,71,23);point=L?V(-.4,-.2,1):V(.5,-.3,1);palm=V(0,-1,0);active=L;break
 case 30:{
 const reach=.35+lift*(PI-.32+.07*deep+.02*u)
 if(L){k=V(10,7,0);a=V(10,6,-43);toe=V(0,0,-1)}
 else{a=V(-10,7,58);pole=V(0,1,.5)}
 w=add(s,V(d*(.16-.1*lift),-cos(reach),sin(reach)).normalize(),56);palm=V(-d,0,0)
 active=L;hand=true;break}
 case 31:
 // One level stick sets both hands.
 point=V(d*.3,1,-.1).normalize();palm=V(0,-.1,-1).normalize()
 w=add(add(V(d*(47+9*enter),chest.y+3,chest.z-12-enter*(17+5*deep+1.2*u)),point,-8),palm,-2.4)
 elbow=V(d*.35,-1,-.25);hand=true;break
 case 32:
 a=V(11*d,7,-13);e=V(15*d,78.5,57)
 w=add(e,V(-.18*d,1,-.12-.5*enter).normalize(),27);hand=true;break
 }
 // A hand that would overstretch the arm stops short instead.
 const span=sub(w,s);if(span.length()>56.6)w=add(s,span.setLength(56.6))
 k??=joint(h,a,pole,43.7,43.7)
 e??=joint(s,w,elbow,30,27)
 return {h,s,k,a,e,w,toe:toe.clone().normalize(),active,hand,point,palm}
 })
 // Lying on the back, the skull rests on the floor whatever the pelvis does.
 return {root,chest,up,left,hips,front,face,gaze,head,arch,limbs,supine:[9,17,18,21,25].includes(i)}
}
