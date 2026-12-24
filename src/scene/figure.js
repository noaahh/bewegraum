import {moves} from '../data.js'
import {pose} from './rig.js'

export function figure(id,t,flip=false,phase=0){
const i=moves[id].motion.rig
let u=(1-Math.cos(t*6.283))/2,v=2*u-1,a=t*6.283,ink='#24394a',teal='#398985',skin='#f4ad80',far='#cc8058',light='#395664',floor='#aecac7'
let h=[190,203],s=[190,126],k=[190,272],f=[190,341],e=[190,173],w=[190,212],K,F,E,W,H,angle=0,curve=0,extra='',front=false,zoom='',foot=0
const path=(d,c,b)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round"/>`,line=(p,q,c,b)=>path('M'+p+' L'+q,c,b),wall=x=>line([x,50],[x,356],floor,7)
switch(i){
case 0:
zoom='translate(-65 -102) scale(1.31)'
h=[165+6*v,290+2*v];s=[197+10*v,213];k=[236,265];f=[204,341];K=[210,258];F=[169,341];e=[243+6*v,217];w=[288+6*v,215];E=[231,206];W=[275,204];angle=6
extra=path('M89 262 Q112 274 134 257 M89 262 l10 -4 M89 262 l4 10 M134 257 l-10 -2 M134 257 l-2 10',teal,3)
break
case 1:front=true;h=[200,317];s=[200,239];k=[246+49*v,277+40*v*v];K=[154+49*v,277+40*v*v];f=[252,342];F=[148,342];e=[241,289];w=[268,340];E=[159,289];W=[132,340];break
case 2:case 3:h=[167,300-7*u];s=[167,220-7*u];k=[235,340];f=[165,341-i%2*16];foot=i===2?180:120;e=[186,265];w=[213,306];break
case 4:case 5:h=[145,333];s=i===4?[119,256]:[189+6*u,269];k=[218,i===4?308:338];f=[289,i===4?286:340];e=i===4?[103,300]:[231,289];w=i===4?[86,345]:[266,320];foot=i===5?-80:phase===2?-45+45*v:-50+32*Math.sin(a)*(phase?-1:1);if(i===4){f[1]+=phase===2?0:7*Math.cos(a);extra=path('M317 302 a30 30 0 1 0 -14 -51',teal,3)}angle=i===5?25:-10;break
case 6:h=[187,300+5*u];s=[235,236];k=[255,340];f=[190,342];K=[117,325];F=[50,340];e=[256,287];w=[270,345];angle=28;break
case 7:case 12:h=[183+7*u,263];s=[183+7*u,183];k=[247,270];f=[249,341];K=[146,340];F=i===7?[78,341]:[133,272];e=[212,227];w=[243,250];if(i===12)extra=wall(119);break
case 8:front=true;h=[231,239];s=[255,169];k=[290,270];f=[300,341];K=[167,289];F=[108,341];e=[292,196-62*u];w=[302,245-157*u];E=[242,226];W=[257,277];break
case 9:front=true;h=[200,277];s=[200,195];k=[261+7*u,283];K=[247+7*u,300];f=[211,340];F=[195,341];e=[267,195];w=[314,195];E=[133,195];W=[86,195];break
case 10:case 23:h=[157,268];s=[239,268];angle=66;k=[157,340];f=[90,340];e=[239,307];w=[239,348];K=k;F=f;E=e;W=w
if(i===10){curve=34*v;angle+=28*v;H=[279,242+23*v]}else{let b=u*1.57;k=[157-68*Math.sin(b),268+72*Math.cos(b)];f=[k[0]-66,k[1]];E=[239+44*Math.sin(b),268+40*Math.cos(b)];W=[E[0]+44*Math.sin(b),E[1]+40*Math.cos(b)]}break
case 11:case 13:case 14:{
let l=i===11,r=l?0:18*u
h=[182,206-r];s=[l?207:188,128-r];k=l?[232,267]:[182,273-r];f=l?[214,341]:[182,341-r];K=l?[146+phase*16,273+phase*9]:i===14?[187,263-r]:k;F=l?[108,341]:i===14?[130,302-r]:f;e=[233,158-r];w=[273,127];extra=wall(281);foot=r*2;break}
case 15:h=[155,263-6*u];s=[155,185-6*u];k=[226,267-6*u];f=[226,341-14*u];foot=29*u;e=[182,227];w=[213,250-6*u];extra=path('M113 350 V280 H184 V350',floor,10);break
case 16:{let r=t<.75?t/.75:(1-t)*4;h=[185+13*r,174+26*r];s=[192+18*r,96+26*r];k=[186+40*r,242+14*r];f=[185,312];K=[227+10*r,238+28*r];F=[249,315+26*r];foot=-18;e=[157,145+26*r];w=h;extra=path('M80 353 V327 H211 V353',floor,6);break}
case 17:case 18:case 21:case 25:{
let r=i===17?Math.min(1,u*3):i===21?0:.67
h=[178-14*r,334-51*r];s=[94,333];H=[52,332];angle=-90;e=[136,342];w=[180,344];k=[228,269];f=[265,341]
if(i===17){K=[211,221+48*(1-r)];F=[251,165+48*(1-r)]}
if(i===18||i===25){function slider(x){let d=245+65*x;return [[(d+168)/2+13,259+38*x],[d,340]]}
;[k,f]=slider(u);[K,F]=slider(i===25?Math.min(1,Math.max(0,u+.14*Math.sin(3*a))):u);if(i===18)extra=line([f[0]-17,355],[f[0]+31,355],teal,6)}
if(i===21){K=[178,262];F=[247,262];E=[94,290];W=[94,247];let b=u*1.32;k=[178+70*Math.sin(b),334-70*Math.cos(b)];f=[k[0]+68,k[1]];e=[94-43*Math.sin(b),333-43*Math.cos(b)];w=[e[0]-43*Math.sin(b),e[1]-43*Math.cos(b)]}
break}
case 19:case 22:case 26:{let r=i===22;h=[186,r?301-4*u:332];s=[105,r?266:327];angle=-78;H=[59,s[1]-8];K=[256,339];F=[i===19?325:300,341];k=[256-14*u,h[1]-(r?-36:i===19?44*u:56*u)];f=i===19?[325-28*u,337-87*u]:F;e=[150,s[1]-35];w=h;E=r?[106,346]:[89,348];W=r?[55,346]:[49,345];break}
case 20:k=[199,271];K=[231,248+7*u];F=[178,286+7*u];e=[157,171];w=h;break
case 28:case 29:case 30:case 31:case 32:{
// Seen from the athlete's right, or from the front with the stick.
front=i===31
const P=pose(i,t,phase),middle=[30,6,8,0,24][i-28],size=1.55
const flat=p=>[front?200+p.x*size:200+(p.z-middle+p.x*(i===29?-.45:.12))*size,352-p.y*size]
const [far,near]=i===29?[P.limbs[1],P.limbs[0]]:P.limbs
;[h,s,H]=[P.root,P.chest,P.head].map(flat);[k,f,e,w]=[near.k,near.a,near.e,near.w].map(flat);[K,F,E,W]=[far.k,far.a,far.e,far.w].map(flat)
angle=front?0:Math.atan2(P.gaze.z,P.gaze.y)*180/Math.PI
if(i===28)foot=-62
if(i===28||i===29)extra=path('M'+flat({x:0,y:38,z:-40})+' L'+flat({x:0,y:38,z:0})+' M'+flat({x:0,y:38,z:-36})+' V352 M'+flat({x:0,y:38,z:-4})+' V352',floor,7)
if(i===28||i===32){const z=i===28?44:55;extra+=path('M'+flat({x:0,y:72,z})+' h62 M'+flat({x:0,y:72,z:z+28})+' V352',floor,7)}
if(front)extra=line([w[0]-34,w[1]],[W[0]+34,W[1]],'#c98a4b',6)
break}
case 24:case 27:front=true;h=[200,203];s=[200,126];k=[222,272];K=[178,272];f=[222,341];F=[178,341];e=i===24?[263-14*u,132-43*u]:[236+38*u,135];w=i===24?[270-27*u,83-43*u]:[246+69*u,132];E=[400-e[0],e[1]];W=[400-w[0],w[1]];extra=i===24?path('M62 352 V22 H338 V352',floor,4):line(w,W,'#ea8b42',6);break
}
let [x,y]=s,[X,Y]=h,rad=angle*Math.PI/180
H??=[x+Math.sin(rad)*44,y-Math.cos(rad)*44]
if([1,2,3,4,5,6,7,10,12,15].includes(i))zoom='translate(-54 -100) scale(1.27)'
if([17,18,19,21,22,23,25,26].includes(i))zoom='translate(0 -59)'
if(i===9){extra='<rect x="60" y="87" width="280" height="285" rx="15" fill="#dfebe8"/>';H=[200,145];foot=65}
if([6,7,10,23].includes(i))foot=0
function leg(k,f,d){let c=d?light:ink
return line(h,k,c,35)+line(k,f,c,24)+line(k,[(k[0]+f[0])/2,(k[1]+f[1])/2],c,28)+`<g transform="translate(${f}) rotate(${d&&i===14?45:d&&[6,7,12,30].includes(i)||i===10||i===23&&d?170:i===23&&!d?170-170*u:foot})"><path d="M-10 -6 L7 -6 Q12 3 25 5 Q32 8 29 14 H-11Z" fill="#fcfffe" stroke="${c}" stroke-width="2.5"/><path d="M-10 11H28 M1 0L10 5L16 3" stroke="${teal}" stroke-width="3" fill="none"/></g>`}
function arm(e,w,d){let p=[x+(front?(d?-22:22):d?-7:0),y],c=d?far:skin
return line(p,e,c,18)+line(e,w,c,15)+line(w,[w[0]+(w[0]-e[0])*.16,w[1]+(w[1]-e[1])*.16],c,13)+line(p,[p[0]*.45+e[0]*.55,p[1]*.45+e[1]*.55],d?'#286868':'#42958f',26)}
let torso=path('M'+h+' Q'+[(x+X)/2,(y+Y)/2+curve]+' '+s,teal,front?51:42)
return `<svg viewBox="0 0 400 400" aria-hidden="true"><ellipse cx="200" cy="${[17,18,19,21,22,23,25,26].includes(i)?304:i===9?350:363}" rx="144" ry="9" fill="#b5d3cf" opacity=".55"/><g transform="${flip?'translate(400 0) scale(-1 1)':''}"><g transform="${zoom}">${extra+arm(E||e,W||w,true)+leg(K||k,F||f,true)+line(s,H,far,20)+torso+leg(k,f,false)+arm(e,w,false)}<g transform="translate(${H}) rotate(${angle})"><rect x="-17" y="-21" width="36" height="45" rx="16" fill="${skin}"/>${front?'':'<path d="M16 -4 L23 7 L16 8" fill="'+skin+'"/>'}<path fill="${ink}" d="M-15 13 Q-28 -4 -20 -18 Q-15 -29 2 -27 Q26 -29 21 -15 Q19 -9 2 -10 L-5 3 L-9 0Z"/><circle cx="-7" cy="4" r="5" fill="${skin}"/><circle cx="${front?8:13}" cy="1" r="1.7" fill="${ink}"/>${front?'<circle cx="-8" cy="1" r="1.7"/>':''}</g></g></g></svg>`
}
