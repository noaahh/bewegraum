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
export function pose(i,time,phase=0){
 const t=time%1,u=.5-.5*cos(2*PI*t),v=u*2-1
 let root=V(0,94.35,0),up=Y,left=X,hips=X,tilt=0,headTilt=0,arch=0
 const raise=.62*u,drop=t<.75?t/.75:(1-t)*4
 // Held stretches move in once, then sink a little further with every breath.
 const enter=ease(time/.8),deep=1-Math.exp(-time/3),lift=ease((time-.45)/.55)
 const bridge=i===17?Math.min(1,u*2):.66
 switch(i){
 case 0:root=V(5*v,35,-20);tilt=.47;headTilt=-.32;break
 case 1:case 4:case 5:root=V(0,11,0);tilt=i===5?.53+.06*u:-.36;break
 case 2:case 3:root=V(0,(i===2?22:31)+2*u,-29);break
 case 6:root=V(0,17+2*u,0);tilt=.72;break
 case 7:case 12:root=V(0,i===7?49:47,(i===7?7:2)+3*u);break
 case 8:root=V(29,47,-19);tilt=1.22;break
 case 9:case 17:case 18:case 21:case 25:{
 root=V(0,11+([9,21].includes(i)?0:29*bridge),0)
 let rise=(root.y-11)/55;up=V(0,-rise,-sqrt(1-rise*rise));root.z=-55-55*up.z;headTilt=Math.asin(rise)
 if(i===9){hips=V(.44,-.898,0);root.y=16}
 break
 }case 10:case 23:root=V(0,51,0);up=Z;arch=i===10?8*v:0;headTilt=i===10?.54*v:-.12;break
 case 11:root=V(0,87-5*phase,3+u);tilt=.22;break
 case 13:case 14:root=V(i===14?10:0,94.35+14*sin(raise),0);tilt=.08;break
 case 15:root=V(0,51+5*u,0);break
 case 16:root=V(10,106-16*drop,-8*drop);tilt=.26*drop;break
 case 19:case 22:case 26:
 root=V(0,i===22?33+u:19,0);up=V(0,i===22?.37:0,-1).normalize()
 left=V(0,i===22?-1:1,i===22?-.37:0).normalize();hips=left;break
 case 20:root=V(10+v,93,-3);break
 case 24:root=V(0,92,0);break
 case 28:root=V(0,51,-14);tilt=.08+enter*(.44+.16*deep+.04*u);headTilt=-.6*tilt;break
 case 29:root=V(0,51,-14);tilt=.04+enter*(.36+.16*deep+.04*u);headTilt=-.5*tilt;break
 case 30:{
 // The pelvis travels on an arc around the planted knee.
 const z=7+enter*(13+5*deep+1.2*u)
 root=V(0,7+sqrt(43.7*43.7-z*z),z);tilt=.03-lift*(.2+.07*deep+.03*u);headTilt=-.4*lift;break}
 case 31:root=V(0,94,0);tilt=-.02-.05*enter;headTilt=-.05;break
 case 32:{
 // The elbows stay on the table, so the shoulders set the hip position.
 tilt=1.36+enter*(.4+.1*deep+.02*u);headTilt=.68*enter
 const y=91.5-enter,shoulder=y+55*cos(tilt)
 root=V(0,y,60-sqrt(884-(78.5-shoulder)**2)-55*sin(tilt));break}
 }
 if(tilt)up=V(0,cos(tilt),sin(tilt))
 if(i===8)left=X.clone().applyAxisAngle(up,.1+1.36*u)
 const front=left.clone().cross(up),chest=add(root,up,55)
 if(i===10||i===23)chest.y=60
 if(i===19||i===26)chest.y=24
 const gaze=up.clone().applyAxisAngle(left,headTilt),face=left.clone().cross(gaze)
 const head=add(add(chest,gaze,20),face,3)
 if([9,17,18,21,25].includes(i))head.set(0,11,chest.z-21)
 const limbs=[1,-1].map(d=>{
 const L=d===1,h=add(root,hips,10*d),s=add(chest,left,19*d)
 let a=V(d*11,7,0),k,e,w=add(s,Y,-56),toe=Z,pole=Z,elbow=V(d*.6,-.8,-1),active=false,hand=false
 switch(i){
 case 0:a.x=22*d;pole=V(.56*d,0,1);toe=V(.32*d,0,1);w=add(s,Z,56);active=true;break
 case 1:{
 // Knees follow a circular locus around the fixed hip-to-ankle axis.
 a=V(42*d,7,52.5);pole=Y.clone().applyAxisAngle(sub(a,h).normalize(),-v*1.55)
 w=V(29*d,8,-33);active=true;break}
 case 2:case 3:
 k=V(10*d,7,i===2?11:6);a=V(10*d,i===2?6:20,i===2?-33:-36);toe=i===2?V(0,0,-1):V(0,-1,.18);w=V(11*d,root.y+6,-5);active=true;break
 case 4:case 5:
 a=V(12*d,i===4?25:7,85);k=mix(h,a,.5);k.y+=4
 toe=i===5?Y:V(phase===2?0:.5*sin(2*PI*t)*(phase?-1:1),.55+(phase===2?.8:.46)*cos(2*PI*t),.65)
 w=i===4?V(d*29,8,-33):V(d*14,14,62);active=i===4;break
 case 6:
 k=L?V(28,7,39):V(-10,7,-42);a=L?V(-7,7,14):V(-10,6,-85);toe=L?V(-1,0,.25):V(0,0,-1)
 w=V(37*d,5,48);active=L;break
 case 7:case 12:
 k=L?V(10,7,i===7?0:-16):V(-10,50,i===7?52:47)
 a=L?(i===7?V(10,6,-43):V(10,49,-21)):V(-10,7,i===7?52:47)
 toe=L?V(0,0,-1):Z;w=i===12&&L?V(38,74,22):V(12*d,56,32);active=L;break
 case 8:
 a=V(55*d,7,0);pole=V(d*.4,0,1)
 w=L?add(s,left,56):V(32,10,40);active=L;hand=L;break
 case 9:
 k=add(h,V(40,1.8*u,16));a=add(k,V(-13,0,41));toe=X;w=add(s,X,56*d);active=true;break
 case 10:case 23:{
 let b=i===23?u*PI/2:0
 k=add(h,V(0,-44*cos(b),-44*sin(b)));a=add(k,V(0,0,-43));toe=V(0,0,-1)
 w=L?V(19,4,55):add(s,V(0,-56*cos(b),56*sin(b)))
 elbow=V(d*.15,0,-1);active=L&&i===23;hand=!L&&i===23;break}
 case 11:
 a.z=L?-31:36;pole=Z;w=V(20*d,141,68);active=L;break
 case 13:case 14:case 15:{
 const b=i===15?.42*u:raise
 a=V(d*11,7+14*sin(b),(i===15?43:0)+16*(1-cos(b)))
 toe=V(0,-sin(b),cos(b));active=true
 if(i===14&&!L){a=V(-10,34,-30);toe=V(0,-.6,1);active=false}
 if(i===15){k=V(10*d,51+6*u,43);w=V(12*d,60+6*u,36)}
 else w=V(d*19,144,57)
 break}
 case 16:a=L?V(10,22,0):V(-10,22-15*drop,23);toe=L?Z:V(0,.45,1);active=L;w=V(d*20,root.y+5,0);break
 case 17:case 18:case 25:{
 let progress=u
 if(i===25){let step=6*u-(L?0:1);progress=0;for(let j=0;j<3;j++)progress+=(1-cos(PI*Math.max(0,Math.min(1,step-2*j))))/6}
 a=V(10*d,7,i===17?51:46+32*progress)
 if(i===17&&!L){let dir=V(0,.17+.39*bridge,1).normalize();k=add(h,dir,43);a=add(k,dir,43)}
 pole=Y;toe=i===17&&L?Z:Y;w=add(s,V(9*d,-6,55));active=L||i!==17;break}
 case 19:case 22:case 26:{
 const upper=i===22?!L:L
 if(i===19){let b=L?.57*u:0;k=add(h,V(0,43*sin(b),43*cos(b)));a=add(k,sub(k,h))}
 if(i===22){k=add(h,V(0,-16,40));a=add(k,V(-42,0,9))}
 if(i===26){a=V(0,L?17:8,63);pole=V(-1,L?1.9*u:0,0)}
 toe=i===22?Z:V(-1,0,0)
 if(upper)w=add(root,V(i===22?6:-6,15,0))
 else if(i===22){e=V(0,5,s.z);w=add(e,X,27)}
 else {e=add(s,V(-29,5,-10));w=add(head,V(0,-10,0))}
 active=upper;break}
 case 20:if(!L)a=V(-12,33,-21);w=V(10+d*20,97,0);active=L;break
 case 21:{
 let b=L?1.39*u:0;k=add(h,V(0,43*cos(b),43*sin(b)));a=add(k,Z,43);toe=Y
 b=L?0:1.54*u;w=add(s,V(0,56*cos(b),-56*sin(b)));active=L;hand=!L;break}
 case 24:case 27:{
 let b=i===24?-.24+1.12*u:1.49*u
 if(i===24){a.z=17;e=add(s,V(d*30*cos(b),30*sin(b),-5));w=add(e,V(d*4,26,0))}
 else w=add(s,V(d*56*sin(b),0,56*cos(b)))
 hand=true;break}
 }
 switch(i){
 case 28:a=V(54*d,7,46.5);pole=Y;toe=V(.35*d,.85,.45);w=V(16*d,78,s.z+sqrt(54*54-(s.y-78)**2));hand=true;break
 case 29:
 a=L?V(-15,63,21):V(-12,7,29)
 k=joint(h,a,L?V(1,.42-.14*enter,.45):Z,43.7,43.7)
 toe=L?V(-.1,.3,1):Z
 w=L?add(k,V(-1,7,-4)):V(-19,70,23);active=L;break
 case 30:{
 const reach=.35+lift*(PI+.05+.12*deep+.03*u)
 if(L){k=V(10,7,0);a=V(10,6,-43);toe=V(0,0,-1)}
 else{a=V(-10,7,58);pole=V(0,1,.5)}
 w=add(s,V(d*(.16-.1*lift),-cos(reach),sin(reach)).normalize(),56)
 active=L;hand=true;break}
 case 31:
 w=V(d*(48+9*enter),s.y+5+4*enter,s.z-9-enter*(24+5*deep+1.2*u))
 elbow=V(d*.35,-1,-.25);hand=true;break
 case 32:
 a=V(11*d,7,-13);e=V(15*d,78.5,60)
 w=add(e,V(-.18*d,1,-.12-.5*enter).normalize(),27);hand=true;break
 }
 k??=joint(h,a,pole,43.7,43.7)
 e??=joint(s,w,elbow,30,27)
 return {h,s,k,a,e,w,toe:toe.clone().normalize(),active,hand}
 })
 return {root,chest,up,left,hips,front,face,gaze,head,arch,limbs}
}
